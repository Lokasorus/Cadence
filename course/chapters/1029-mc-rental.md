{"id": "mc-rental", "p": "lld", "g": "Machine coding", "title": "Car rental", "level": "Advanced", "tags": ["Separate the reservation calendar from physical custody", "Machine coding"], "prerequisites": "Intervals, state machines and integer pricing", "related": ["mc-meetings", "mc-hotel"], "sources": {"PostgreSQL: Documentation: 19: 8.17. Range Types": "https://www.postgresql.org/docs/current/rangetypes.html", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Separate the reservation calendar from physical custody

A car is booked from day 1 until day 4 and again from day 4 until day 6. The first customer returns late. A calendar that declares the car free at midnight could hand out a second rental while the first driver still has the keys. Conversely a single rented flag would make it impossible to accept future bookings. Planned use and actual custody answer different questions.

Build a desk for one identified car at one branch. Reserve whole days on half-open intervals, reject overlap and freeze the quoted daily rate at booking. Pickup requires a valid reservation during its window and physical availability. Return requires the current rental ID. Charge the reserved duration plus each extra day beyond the promised end at the same rate. Early returns earn no refund in this example. Replay of a completed return should reproduce the original bill.

## Contracts across the handover

The calendar owns planned intervals. The active ID owns the vehicle until a valid return releases it. A closed record holds an immutable bill. Retain the calendar interval even after an early return in this conservative policy. A real desk may release unused days after inspection. No automatic reassignment occurs here. A delayed pickup needs an explicit alternative or compensation policy outside this single-car object.

The example processes commands in chronological order using integer days. Rates and timestamps are bounded so that multiplication fits a signed 64-bit total. The amounts represent a synthetic tariff in minor units. Fuel, deposits, taxes and damage assessment are outside the contract.

```dot
"Reservation A [1,4)" -> "A holds keys"
"Reservation B [4,6)" -> "Pickup at day 4"
"A holds keys" -> "Pickup at day 4"
"Pickup at day 4" -> "Blocked"
"Blocked" -> "A returns day 5" -> "B can collect"
```

## Worked example

Reserve A at 100 per day for three days and B at 120 for two. A third request for [3,5) conflicts. Issue the keys to A on day 1. On day 4 B has a valid calendar entry yet cannot collect. A returns on day 5 owing 3 times 100 plus 100, giving 400. Hand the keys to B and replay A's return on day 6. It should still report 400 and leave B in custody. B's original quote totals 240.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <map>
#include <algorithm>
#include <cassert>
using namespace std;
class Desk {
    struct Booking {int start,end,rate,pickup=-1; long long bill=-1;};
    map<int,Booking> rows;
    int active=0,serial=0;
public:
    int reserve(int s,int e,int rate){
        if(s<0 || e<=s || rate<=0) return 0;
        for(auto& x:rows)
            if(s<x.second.end && x.second.start<e) return 0;
        rows[++serial]={s,e,rate};
        return serial;
    }
    bool collect(int id,int day){
        if(active || !rows.count(id)) return false;
        auto& b=rows.at(id);
        if(b.pickup>=0 || day<b.start || day>=b.end) return false;
        active=id;
        b.pickup=day;
        return true;
    }
    long long finish(int id,int day){
        if(!rows.count(id)) return -1;
        auto& b=rows.at(id);
        if(b.bill>=0) return b.bill;
        if(active!=id || day<b.pickup) return -1;
        b.bill=1LL*b.rate*(max(day,b.end)-b.start);
        active=0;
        return b.bill;
    }
};
int main(){
    Desk d;
    int a=d.reserve(1,4,100), b=d.reserve(4,6,120);
    assert(!d.reserve(3,5,80));
    d.collect(a,1);
    cout<<d.collect(b,4)<<"\n";
    cout<<d.finish(a,5)<<"\n";
    cout<<d.collect(b,5)<<"\n";
    cout<<d.finish(a,6)<<"\n";
    cout<<d.finish(b,6)<<"\n";
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.*;
public class Plan {
    static class Booking {
        final int start,end,rate;
        int pickup=-1;
        long bill=-1;
        Booking(int s,int e,int r){start=s; end=e; rate=r;}
    }
    Map<Integer,Booking> rows=new HashMap<>();
    int serial,active;
    int reserve(int s,int e,int rate){
        if(s<0 || e<=s || rate<=0) return 0;
        for(var b:rows.values()) if(s<b.end && b.start<e) return 0;
        rows.put(++serial,new Booking(s,e,rate));
        return serial;
    }
    boolean collect(int id,int day){
        var b=rows.get(id);
        if(active!=0 || b==null || b.pickup>=0 || day<b.start || day>=b.end)
            return false;
        active=id;
        b.pickup=day;
        return true;
    }
    long finish(int id,int day){
        var b=rows.get(id);
        if(b==null) return -1;
        if(b.bill>=0) return b.bill;
        if(active!=id || day<b.pickup) return -1;
        b.bill=(long)b.rate*(Math.max(day,b.end)-b.start);
        active=0;
        return b.bill;
    }
    public static void main(String[] args){
        Plan d=new Plan();
        int a=d.reserve(1,4,100), b=d.reserve(4,6,120);
        assert d.reserve(3,5,80)==0;
        d.collect(a,1);
        System.out.println(d.collect(b,4)?1:0);
        System.out.println(d.finish(a,5));
        System.out.println(d.collect(b,5)?1:0);
        System.out.println(d.finish(a,6));
        System.out.println(d.finish(b,6));
    }
}
```

```text
0
400
1
400
240
```

## Reading the result

Zero and one report unsuccessful and successful handovers. The repeated 400 comes from the stored bill. If the code cleared active before recognizing a replay, B's final return would fail. The full charge to B illustrates the chosen pricing rule. A service credit for lost time should be recorded separately with its reason.

The scan costs O(n) per booking and history uses O(n) space. Pickup and return use O(log n) tree lookups or expected O(1) hash lookups. Replace the scan with predecessor and successor checks when reservation volume grows. Protect reservations per vehicle and serialize custody transitions. A transaction must store both the returned status and final invoice before advertising availability.

## Interview questions

### Why store the rate with the booking?

A catalog update should affect future quotes. An existing contract needs its accepted amount and pricing version for later reconciliation.

### How do you support servicing after return?

Release the customer custody record but move the vehicle to inspection. Open it for pickup only after clearance. Maintenance windows also block future reservations.

### What changes for a class reservation across branches?

Track aggregate capacity by class, location and time. Moving a specific vehicle consumes availability at the origin and creates it at the destination after transit and inspection. Revalidate a concrete assignment at pickup.

## Revision

A calendar reserves future time. A custody record controls physical handover. A stored invoice makes return retries safe.
