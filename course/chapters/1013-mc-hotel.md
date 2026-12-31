{"id": "mc-hotel", "p": "lld", "g": "Machine coding", "title": "Hotel", "level": "Advanced", "tags": ["Find a room that stays free for the whole visit", "Machine coding"], "prerequisites": "Sorted maps and interval overlap", "related": ["smells", "mc-seats"], "sources": {"System Design of Airbnb | Hotel Reservation System - GeeksforGeeks": "https://www.geeksforgeeks.org/system-design/system-design-of-airbnb-hotel-reservation-system/", "PostgreSQL: Documentation: 19: 8.17. Range Types": "https://www.postgresql.org/docs/current/rangetypes.html"}, "date": "2026-12-31"}

## Find a room that stays free for the whole visit

A guest needs the same room for nights 10 and 11. Room A is free only on the first night and room B only on the second. A nightly vacancy count says one room is available on each date, but there is no single valid assignment. Choose the data structure based on whether moving rooms is permitted.

Represent each confirmed stay as a half-open interval [arrival, departure). The arrival date counts as an occupied night and the departure date does not. Adjacent visits may therefore share a checkout boundary. Dates here are integer hotel-local day numbers. Require arrival strictly before departure. Keep one ordered map per room, keyed by arrival, and maintain a nonoverlap invariant.

## Why two neighbors are enough

For a requested interval find the first existing stay with start at least the requested start. If that stay starts before the proposed departure it conflicts. Otherwise all later stays are safe. The immediately preceding stay covers the proposed start if its departure is later. Earlier stays have already ended because the invariant forbids existing overlaps. Checking just these neighbors avoids scanning the entire history.

```dot
graph [rankdir=TB]
"Requested interval [12,15)" -> "First start at or after 12"
"First start at or after 12" -> {"Predecessor [10,12)" "Successor [15,18)"}
{"Predecessor [10,12)" "Successor [15,18)"} -> "Both touch only · accept"
```

## Worked example

A room already contains [10,12) and [15,18). A two-night request [11,13) overlaps the predecessor. A three-night request [13,16) overlaps the successor. The interval [12,15) fits exactly between them. A duplicate start must be rejected. Cancellation requires the correct reservation ID so an old request cannot cancel a replacement.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <map>
#include <iterator>
#include <cassert>
class Room {
    struct Stay { int end,id; };
    std::map<int,Stay> calendar;
    int next=1;
public:
    int book(int a,int b){
        if(a<0 || a>=b) return 0;
        auto it=calendar.lower_bound(a);
        if(it!=calendar.end() && it->first<b) return 0;
        if(it!=calendar.begin() && std::prev(it)->second.end>a) return 0;
        int id=next++;
        calendar.emplace(a,Stay{b,id}); return id;
    }
    bool cancel(int start,int id){
        auto it=calendar.find(start);
        if(it==calendar.end() || it->second.id!=id) return false;
        calendar.erase(it); return true;
    }
};
int main(){
    Room r;
    r.book(10,12); r.book(15,18);
    std::cout << r.book(11,13) << "\n";
    std::cout << r.book(13,16) << "\n";
    int stay=r.book(12,15);
    std::cout << stay << "\n";
    bool removed=r.cancel(12,stay);
    int replacement=r.book(12,14);
    assert(removed && replacement!=0 && !r.cancel(12,stay));
    std::cout << replacement << "\n";
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.TreeMap;
public class Plan {
    record Stay(int end,int id){}
    final TreeMap<Integer,Stay> cal=new TreeMap<>();
    int next=1;
    int book(int a,int b){
        if(a<0 || a>=b) return 0;
        var right=cal.ceilingEntry(a);
        var left=cal.lowerEntry(a);
        if(right!=null && right.getKey()<b) return 0;
        if(left!=null && left.getValue().end()>a) return 0;
        int id=next++; cal.put(a,new Stay(b,id)); return id;
    }
    boolean cancel(int day,int id){
        var row=cal.get(day);
        if(row==null || row.id()!=id) return false;
        cal.remove(day); return true;
    }
    public static void main(String[] args){
        var r=new Plan();
        r.book(10,12); r.book(15,18);
        System.out.println(r.book(11,13)); System.out.println(r.book(13,16));
        int stay=r.book(12,15); System.out.println(stay);
        boolean removed=r.cancel(12,stay);
        int replacement=r.book(12,14);
        assert removed && replacement!=0 && !r.cancel(12,stay);
        System.out.println(replacement);
    }
}
```

```text
0
0
3
4
```

## Reading the result

The two zeros mean conflicts, followed by IDs 3 and 4. Rejections do not advance the ID counter. For n stays, lookup and insertion are O(log n) in a balanced tree. Checking r rooms sequentially costs up to O(r log(n+1)) when each has at most n stays. Filter by room type and accessibility first, then perform the exact interval check.

Two concurrent callers can both see an empty gap. Serialize condition checking and insertion per room, or use a database constraint excluding overlapping intervals for the same room. The example handles one calendar and assumes bounded IDs. A multi-room transaction needs an ordering rule to avoid acquiring room locks inconsistently and must release all tentative assignments if any room fails.

## Interview questions

### Why does equality at departure work?

The departure day is outside the occupied interval. A new guest arriving on that day shares no overnight stay. Add a cleaning buffer explicitly if operations require one.

### What breaks if an imported calendar already overlaps?

A much earlier long interval could cover the request even when the immediate predecessor ends early. Validate imported data or use an interval structure designed for overlaps.

### How would you reschedule an existing stay?

Check the proposed interval while excluding its own old record and commit the replacement atomically. Do not delete the original first and lose it when the replacement conflicts.

## Revision

Define what a night means, maintain nonoverlapping intervals per room and compare predecessor and successor before claiming the gap.
