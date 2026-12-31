{"id": "mc-parking", "p": "lld", "g": "Machine coding", "title": "Parking lot", "level": "Intermediate", "tags": ["Allocate the smallest suitable parking bay", "Machine coding"], "prerequisites": "Maps, sets and ownership", "related": ["lld-raii", "uml-multiplicity"], "sources": {"Designing Parking Lot (Garage) System | System Design - GeeksforGeeks": "https://www.geeksforgeeks.org/system-design/designing-parking-lot-garage-system-system-design/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Allocate the smallest suitable parking bay

Two cars enter a garage that has one compact space and one large space. The first vehicle is compact. A naive search over unordered free spaces may give it the large space, leaving the incoming van unable to park even though a feasible assignment existed. An availability counter alone cannot answer which bay is free or which vehicle may release it.

## Requirements and contract

Model a single garage with numbered bays. A compact car can use either size. A van requires a large bay. Prefer a compact bay when possible and break ties by lower number. A plate may hold one active ticket. Leaving requires the exact active ticket. An old exit message must never release a bay that has been reassigned. We defer pricing, physical gate control, EV charging and lost-ticket recovery.

A ticket ID identifies one stay. A bay ID identifies reusable space. The garage keeps a sorted free set per size, a map from ticket to stay and a set of active plates. Every bay belongs either to the free pool or to exactly one active stay. A reservation must update these views as one logical operation.

```dot
node [shape=box,style=filled]
"Entry desk" -> "Garage" [label="park(plate, size)"]
"Exit desk" -> "Garage" [label="leave(ticket)"]
"Garage" -> {"Compact free set" "Large free set"}
"Garage" -> "Active stays" [label="ticket lookup"]
"Active stays" -> "Plate and bay"
```

## Worked example

Initialize compact bay 1 and large bay 2. Car A receives ticket 1 for bay 1. A second request for A is rejected. Van B takes bay 2 with ticket 2. Another van cannot fit. After A exits, C takes bay 1 with ticket 3. Replaying the first exit must fail. It must not make bay 1 available while C still holds ticket 3.

The returned zero is reserved for rejection. A production API would use a result type to distinguish duplicate entry, invalid plate and no suitable space. The small fixed inventory makes every allocation observable.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <map>
#include <set>
#include <string>
#include <cassert>
#include <iostream>
class Garage {
    struct Stay { std::string plate; int bay; };
    std::set<int> small{1}, large{2};
    std::set<std::string> plates;
    std::map<int,Stay> stays;
    int next=1;
public:
    int park(const std::string& plate,bool van){
        if(plate.empty() || plates.count(plate)) return 0;
        auto& pool=(!van && !small.empty())?small:large;
        if(pool.empty()) return 0;
        int bay=*pool.begin(), id=next++;
        stays.emplace(id,Stay{plate,bay});
        pool.erase(bay); plates.insert(plate);
        return id;
    }
    bool leave(int ticket){
        auto it=stays.find(ticket);
        if(it==stays.end()) return false;
        int bay=it->second.bay;
        (bay==1?small:large).insert(bay);
        plates.erase(it->second.plate); stays.erase(it);
        return true;
    }
    int bay(int ticket) const { return stays.at(ticket).bay; }
};
int main(){
    Garage g;
    int a=g.park("A",false), duplicate=g.park("A",false);
    int b=g.park("B",true), full=g.park("D",true);
    std::cout << a << " " << g.bay(a) << " " << duplicate << "\n";
    std::cout << b << " " << g.bay(b) << " " << full << "\n";
    bool left=g.leave(a);
    int c=g.park("C",false);
    bool stale=g.leave(a);
    std::cout << c << " " << g.bay(c) << " " << stale << "\n";
    assert(left && !stale && !g.park("D",false));
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.*;
public class Plan {
    record Stay(String plate,int bay){}
    final TreeSet<Integer> small=new TreeSet<>(Set.of(1)), large=new TreeSet<>(Set.of(2));
    final Set<String> plates=new HashSet<>();
    final Map<Integer,Stay> stays=new HashMap<>();
    int next=1;
    int park(String plate,boolean van){
        if(plate.isEmpty() || plates.contains(plate)) return 0;
        var pool=(!van && !small.isEmpty())?small:large;
        if(pool.isEmpty()) return 0;
        int id=next++, bay=pool.pollFirst();
        stays.put(id,new Stay(plate,bay)); plates.add(plate);
        return id;
    }
    boolean leave(int ticket){
        var stay=stays.remove(ticket);
        if(stay==null) return false;
        (stay.bay()==1?small:large).add(stay.bay());
        plates.remove(stay.plate()); return true;
    }
    public static void main(String[] args){
        var g=new Plan();
        int a=g.park("A",false), duplicate=g.park("A",false);
        int b=g.park("B",true), full=g.park("D",true);
        System.out.println(a+" "+g.stays.get(a).bay()+" "+duplicate);
        System.out.println(b+" "+g.stays.get(b).bay()+" "+full);
        boolean left=g.leave(a);
        int c=g.park("C",false);
        boolean stale=g.leave(a);
        System.out.println(c+" "+g.stays.get(c).bay()+" "+(stale?1:0));
        assert left && !stale && g.park("D",false)==0;
    }
}
```

```text
1 1 0
2 2 0
3 1 0
```

## Reading the result

The ticket sequence differs from the reused bay number on the last line. That distinction protects C against the stale exit. Extend the fixture to many bays with an immutable map from bay ID to size instead of the two-bay test in leave. Ordered free sets support logarithmic removal and insertion. Storage is linear in bays and active stays. The demonstration assumes bounded ticket numbers, successful allocations and serialized calls.

For several entry gates, guard the entire selection and update under a garage lock or a database transaction. Enforce uniqueness of active bay and plate. A real gate may fail to open after a committed ticket. Store a pending admission and reconcile with the gate event before releasing space. Persist an entry request key to return the same ticket on retries.

## Interview questions

### Why prefer the smallest adequate bay?

It preserves scarce large bays for vehicles with fewer choices. If accessibility or reserved spaces matter, classify eligibility before applying this preference.

### How would you add pricing?

Capture entry time and tariff version on the stay. Use a separate fee policy to price the recorded interval, then track payment and release as distinct transitions.

### How would you test simultaneous arrivals?

Start two requests against one remaining suitable bay using a barrier. Assert exactly one active ticket and one rejection and verify both indexes agree after the winning vehicle leaves.

## Revision

Separate vehicle, stay and bay identities. Define fit, tie-breaking and release rules, then defend the whole allocation invariant across retries and concurrent gates.
