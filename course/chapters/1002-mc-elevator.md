{"id": "mc-elevator", "p": "lld", "g": "Machine coding", "title": "Elevator", "level": "Advanced", "tags": ["Schedule a single car without losing a stop", "Machine coding"], "prerequisites": "Sorted sets, queues and state transitions", "related": ["uml-state", "disk"], "sources": {"Elevator System Low-Level Design (LLD) - GeeksforGeeks": "https://www.geeksforgeeks.org/system-design/elevator-system-low-level-design-lld/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Schedule a single car without losing a stop

An elevator interview can mix two problems. A group dispatcher assigns a hall request to a car. A car scheduler orders the stops already assigned to one car. Solve the second problem first. Accept destination floors 0 through 10, collapse repeated stops, serve a request at the current floor immediately and preserve direction while stops remain ahead. Once none remain, reverse toward pending work. This is a discrete scheduling exercise with no physical control interface.

A FIFO queue is easy to implement but can send a car from 3 to 9, down to 1 and back up to 7. A nearest-stop rule reduces some local distance but can oscillate around a busy floor. A directional sweep makes the service order easier to explain. An ordered set supports successor and predecessor lookup without moving every queued request.

## Define a step precisely

One step selects the next requested stop, records the direction of travel, removes it from the pending set and moves the simulated position directly to that floor. Requests enter only between steps. This removes ambiguity about a new request arriving while a car is moving. A continuous model would have to define when a new stop is still reachable.

```dot
"Pending stops" -> "Current floor requested?"
"Current floor requested?" -> "Serve here" [label="yes"]
"Current floor requested?" -> "Find next in direction" [label="no"]
"Find next in direction" -> "Reverse once" [label="none ahead"]
"Reverse once" -> "Select nearest in new direction"
"Find next in direction" -> "Serve and erase" [label="found"]
"Select nearest in new direction" -> "Serve and erase"
```

## Worked example

Start at floor 3 moving upward. Add [9,1,7,7,3]. The set contains [1,3,7,9]. Stop at 3 with no travel, then 7 and 9. There is no higher destination. Reverse and finish at 1. The total distance is 0 + 4 + 2 + 8 = 14 floors. A strict FIFO traversal of the distinct input [9,1,7,3] would cover 24 floors for this trace.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <set>
#include <iostream>
#include <cassert>
#include <iterator>
#include <cstdlib>
class Car {
    std::set<int> pending;
    int floor=3;
    bool up=true;
public:
    bool request(int f){
        return f>=0 && f<=10 && pending.insert(f).second;
    }
    int step(){
        if(pending.empty()) return -1;
        auto it=pending.lower_bound(floor);
        if(it==pending.end()) { up=false; it=std::prev(it); }
        else if(*it!=floor && !up){
            if(it==pending.begin()) up=true;
            else --it;
        }
        floor=*it; pending.erase(it);
        return floor;
    }
};
int main(){
    Car c;
    for(int f:{9,1,7,7,3}) c.request(f);
    int last=3, total=0;
    for(int f=c.step(); f!=-1; f=c.step()){
        std::cout << f << " ";
        total+=std::abs(f-last); last=f;
    }
    std::cout << "distance " << total << "\n";
    assert(total==14 && !c.request(11));
    c.request(5); assert(c.step()==5);
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.TreeSet;
public class Plan {
    final TreeSet<Integer> stops=new TreeSet<>();
    int floor=3;
    boolean up=true;
    boolean request(int f){ return f>=0 && f<=10 && stops.add(f); }
    int step(){
        if(stops.isEmpty()) return -1;
        Integer next=up?stops.ceiling(floor):stops.floor(floor);
        if(next==null){
            up=!up;
            next=up?stops.first():stops.last();
        }
        stops.remove(next); floor=next;
        return floor;
    }
    public static void main(String[] args){
        var c=new Plan();
        for(int f:new int[]{9,1,7,7,3}) c.request(f);
        int last=3,total=0;
        for(int f=c.step();f!=-1;f=c.step()){
            System.out.print(f+" ");
            total+=Math.abs(f-last); last=f;
        }
        System.out.println("distance "+total);
        assert total==14 && !c.request(11);
        c.request(5); assert c.step()==5;
    }
}
```

```text
3 7 9 1 distance 14
```

## Reading the result

C++ lower_bound returns the first floor at least as high as the car. When moving down, its predecessor is the next lower floor unless an exact match exists. The end iterator case is safe because the set is nonempty. Java supplies both ceiling and floor directly. With k distinct pending stops, requests and selections cost O(log k) time and storage is O(k).

Repeated arrivals at the current floor could postpone movement indefinitely in this simple policy. A production scheduler can limit reopens, age waiting calls and process events on one serialized queue per car. Hall calls also have a direction, so one set of floor numbers is insufficient for independent up and down pickups. Position, door interlocks and emergency controls require separate certified systems.

## Interview questions

### Why collapse duplicate stops?

One visit can satisfy multiple destination requests. Preserve individual request IDs separately if passengers require acknowledgement or cancellation.

### How would you extend this to several cars?

Score each car by estimated pickup time along its planned stops, capacity and service status. Assign each request to one car atomically and revise an assignment only under a defined policy.

### Is this an optimal scheduling algorithm?

It gives a deterministic directional policy, not an optimum for every arrival sequence. Compare total travel and high-percentile wait under recorded workloads and include fairness.

## Revision

Separate car assignment from the ordering of a single car's stops. Define a step, handle exact matches and boundaries, then test direction reversal and empty input.
