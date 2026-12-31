{"id": "mc-seats", "p": "lld", "g": "Machine coding", "title": "BookMyShow", "level": "Advanced", "tags": ["Hold an entire block of seats or leave every seat free", "Machine coding"], "prerequisites": "State transitions and atomic claims", "related": ["idempotency", "lld-raii"], "sources": {"Design a movie ticket booking system like Bookmyshow - GeeksforGeeks": "https://www.geeksforgeeks.org/system-design/design-movie-ticket-booking-system-like-bookmyshow/", "PostgreSQL: Documentation: 19: 13.3. Explicit Locking": "https://www.postgresql.org/docs/current/explicit-locking.html"}, "date": "2026-12-31"}

## Hold an entire block of seats or leave every seat free

A cinema displays A1 and A2 as free to two customers. One asks for both, another asks for A2 and A3. A naive implementation marks each seat as it loops and returns an error when it reaches a conflict. The second customer may then lose A3 even though the booking failed. Visibility on the seating chart is only a hint. The hold operation must own the final decision.

## Scope and contract

Model one show with three seats. A hold contains a fresh identity, owner and expiry minute. A request contains distinct seat numbers. Reject any unknown or unavailable seat before changing inventory. A hold is active for five minutes in a half-open interval, so an operation exactly at expiry may reclaim it. Confirmation requires the original holder and a still-active hold. Confirmed seats remain booked. Payment authorization and refunds are separate workflows.

Use a single map of hold records with their seat sets. Scanning the map is adequate for this small fixture and keeps a group together. A per-seat index speeds up a large venue but must agree with the canonical hold at all times. Assume nondecreasing, bounded server time and a serialized sequence of requests.

```dot
"Request A1, A2" -> "Validate entire set"
"Validate entire set" -> "No changes" [label="conflict"]
"Validate entire set" -> "Held · identity and deadline" [label="all free"]
"Held · identity and deadline" -> "Booked" [label="owner confirms before deadline"]
"Held · identity and deadline" -> "Available" [label="expires"]
```

## Worked example

At minute 10 member 7 holds seats 1 and 2 until 15. At 11 member 8 requests 2 and 3 and receives no hold. A separate request for 3 succeeds, proving the failed group did not consume it. At minute 15 member 9 reclaims 1 and 2. The old holder's delayed confirmation must fail even though the requested seats are held again. Member 9 can confirm them.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <map>
#include <vector>
#include <set>
#include <cassert>
#include <iostream>
using namespace std;
class Show {
    struct Hold { int owner,end; set<int> seats; bool booked; };
    map<int,Hold> records;
    int next=1;
public:
    int hold(int owner,vector<int> wanted,int now){
        set<int> ids(wanted.begin(),wanted.end());
        if(owner<=0 || ids.empty() || ids.size()!=wanted.size() ||
           *ids.begin()<1 || *ids.rbegin()>3) return 0;
        for(const auto& row:records){
            const auto& h=row.second;
            if(!h.booked && now>=h.end) continue;
            for(int s:ids) if(h.seats.count(s)) return 0;
        }
        int id=next++;
        records.emplace(id,Hold{owner,now+5,ids,false});
        return id;
    }
    bool confirm(int key,int owner,int now){
        auto it=records.find(key);
        if(it==records.end() || it->second.owner!=owner) return false;
        auto& h=it->second;
        if(!h.booked && now>=h.end) return false;
        h.booked=true;
        return true;
    }
};
int main(){
    Show s;
    int a=s.hold(7,{1,2},10);
    int collision=s.hold(8,{2,3},11), other=s.hold(8,{3},11);
    int b=s.hold(9,{1,2},15);
    cout << a << " " << collision << " " << other << " " << b << "\n";
    bool old=s.confirm(a,7,15), ok=s.confirm(b,9,15);
    cout << boolalpha << old << " " << ok << "\n";
    assert(!old && ok && s.confirm(b,9,30) && !s.hold(7,{2},30));
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.*;
public class Plan {
    static class Hold {
        final int owner,end; final Set<Integer> seats; boolean booked;
        Hold(int o,int e,Set<Integer> s){owner=o;end=e;seats=Set.copyOf(s);}
    }
    final Map<Integer,Hold> records=new HashMap<>();
    int next=1;
    int hold(int owner,List<Integer> wanted,int now){
        var ids=new TreeSet<>(wanted);
        if(owner<=0 || ids.isEmpty() || ids.size()!=wanted.size() ||
           ids.first()<1 || ids.last()>3) return 0;
        for(Hold h:records.values())
            if((h.booked || now<h.end) && !Collections.disjoint(ids,h.seats)) return 0;
        int id=next++;
        records.put(id,new Hold(owner,now+5,ids)); return id;
    }
    boolean confirm(int id,int owner,int now){
        var h=records.get(id);
        if(h==null || h.owner!=owner || (!h.booked && now>=h.end)) return false;
        h.booked=true; return true;
    }
    public static void main(String[] args){
        Plan s=new Plan();
        int a=s.hold(7,List.of(1,2),10), collision=s.hold(8,List.of(2,3),11);
        int other=s.hold(8,List.of(3),11), b=s.hold(9,List.of(1,2),15);
        System.out.println(a+" "+collision+" "+other+" "+b);
        System.out.println(s.confirm(a,7,15)+" "+s.confirm(b,9,15));
        assert s.confirm(b,9,30) && s.hold(7,List.of(2),30)==0;
    }
}
```

```text
1 0 2 3
false true
```

## Reading the result

The first line contains the hold IDs with zero for refusal. The final assertion tests a repeated successful confirmation and a later conflicting request. The scan costs O(h) for h stored records with the fixed seat bound. Memory grows with history, including expired holds. Archive expired records or maintain a separate expiry index when the volume justifies it.

A database implementation should lock the affected show-seat rows in a consistent order, validate all rows against authoritative time and commit the group together. Include the hold ID in any cleanup condition. Do not keep database locks while waiting for a payment service. If payment succeeds after expiry, reconcile the charge and the failed booking with an explicit compensation policy.

## Interview questions

### Why use a separate hold identity when the owner is known?

A person can make multiple attempts for the same seats. A delayed response for an earlier attempt must never confirm a newer reservation.

### Can a timer alone guarantee expiry?

A cleanup timer can run late. The read and mutation paths must evaluate the deadline independently so expired seats can be reclaimed safely.

### How would you test a race for the final seat?

Synchronize two separate transactions just before claiming it. Require exactly one successful claim and no residual assignments for the loser, then retry the winning confirmation and verify one booking.

## Revision

Treat the seating chart as a view, validate the whole requested set and guard each transition with identity, owner and server time.
