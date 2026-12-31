{"id": "mc-rides", "p": "lld", "g": "Machine coding", "title": "Ride booking", "level": "Advanced", "tags": ["Separate finding a nearby driver from claiming one", "Machine coding"], "prerequisites": "Maps, ordering and atomic updates", "related": ["mc-parking", "strategy"], "sources": {"H3: Uber’s Hexagonal Hierarchical Spatial Index": "https://www.uber.com/en-IN/blog/h3/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Separate finding a nearby driver from claiming one

Two riders request a trip from the same street. Each search sees driver 3 as nearest. The first version returns that driver to both riders and marks the driver busy in a later callback. The lookup was correct when performed, but the assignment operation failed to protect exclusivity.

For an interview-sized service, separate a ranking rule from the operation that reserves a driver. Use a small grid, absolute block distance and a smaller driver ID to break ties. Ignore drivers more than five blocks away and drivers already assigned. A request ID identifies one attempt. Repeat calls for the same request and pickup return the original result. Reusing the ID with a different pickup is an error.

## Choose the source of truth

The dispatcher stores the active request ID alongside each driver. The result table preserves past responses even after a ride ends. Completion releases a driver only when the request ID matches the current assignment. Treat IDs and coordinates as bounded validated inputs. Here we assume immediate driver acceptance. A real offer introduces pending, accepted, declined and expired states.

```dot
"Pickup" -> "Eligible drivers" -> "Rank by distance then ID"
"Rank by distance then ID" -> "Conditional claim"
"Conditional claim" -> "Record assignment" [label="available"]
"Conditional claim" -> "Refresh candidates" [label="changed"]
"Record assignment" -> "Finish matching ride"
```

## Worked example

Drivers 3 and 5 are at (1,0) and (−1,0). Both are one block from the origin. Request 101 gets driver 3. Repeating it returns 3 without consuming driver 5. Request 102 then gets 5. A third request receives zero, meaning no nearby driver. Finishing 101 frees 3 for a new request. A delayed duplicate completion for 101 must not clear the new assignment.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <map>
#include <iostream>
#include <cassert>
#include <cstdlib>
#include <stdexcept>
using namespace std;
struct Driver { int x,y,trip=0; };
struct Result { int x,y,id; };
class Dispatch {
    map<int,Driver> drivers{{3,{1,0}},{5,{-1,0}}};
    map<int,Result> past;
public:
    int request(int key,int x,int y){
        if(key<=0) throw invalid_argument("key");
        auto p=past.find(key);
        if(p!=past.end()){
            if(x!=p->second.x || y!=p->second.y) throw invalid_argument("conflict");
            return p->second.id;
        }
        int best=0, cost=6;
        for(const auto& entry:drivers){
            auto d=entry.second;
            int distance=abs(x-d.x)+abs(y-d.y);
            if(!d.trip && distance<cost){ cost=distance; best=entry.first; }
        }
        past.emplace(key,Result{x,y,best});
        if(best) drivers.at(best).trip=key;
        return best;
    }
    bool finish(int id,int key){
        auto it=drivers.find(id);
        if(it==drivers.end() || key<=0 || it->second.trip!=key) return false;
        it->second.trip=0; return true;
    }
};
int main(){
    Dispatch d;
    for(int key:{101,101,102,103}) cout << d.request(key,0,0) << "\n";
    d.finish(3,101);
    cout << d.request(104,0,0) << "\n";
    assert(!d.finish(3,101) && d.request(105,0,0)==0);
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.*;
public class Plan {
    record Result(int x,int y,int driver){}
    final TreeMap<Integer,Integer> axis=new TreeMap<>(Map.of(3,1,5,-1));
    final Map<Integer,Integer> active=new HashMap<>();
    final Map<Integer,Result> past=new HashMap<>();
    int request(int key,int x,int y){
        if(key<=0) throw new IllegalArgumentException();
        var old=past.get(key);
        if(old!=null){
            if(old.x()!=x || old.y()!=y) throw new IllegalArgumentException("conflict");
            return old.driver();
        }
        int best=0,cost=6;
        for(var e:axis.entrySet()){
            int dist=Math.abs(x-e.getValue())+Math.abs(y);
            if(!active.containsKey(e.getKey()) && dist<cost){best=e.getKey();cost=dist;}
        }
        past.put(key,new Result(x,y,best));
        if(best!=0) active.put(best,key);
        return best;
    }
    boolean finish(int id,int key){return active.remove(id,key);}
    public static void main(String[] args){
        var d=new Plan();
        for(int k:new int[]{101,101,102,103}) System.out.println(d.request(k,0,0));
        d.finish(3,101);
        System.out.println(d.request(104,0,0));
        assert !d.finish(3,101) && d.request(105,0,0)==0;
    }
}
```

```text
3
3
5
0
3
```

## Reading the result

Ordered iteration and strict improvement implement the tie rule. Java stores just the x coordinate because both fixture drivers lie on the horizontal axis. A search scans d drivers and result history grows with requests. The C++ history lookup adds O(log requests). Zero is a recorded final result for this attempt. A new attempt uses a fresh key.

A city-scale candidate service can partition coordinates into nearby cells and expand outward. Distance on roads and pickup ETA may differ from geometric distance. A spatial index narrows the candidate list. It cannot grant ownership. At commit time compare the driver's current availability and version, then persist the winning claim and outcome atomically. Serialize the local example before using it from multiple threads.

## Interview questions

### Why store both the request and its result?

It protects retries after a lost response and detects accidental reuse with different input. Remembering only the active driver loses that history on completion.

### What if the nearest driver declines?

Release only that offer's reservation and choose a fresh eligible candidate. Bound the number of offers and record the drivers already tried.

### How would you handle stale location updates?

Include a location timestamp and monotonically ordered update version. Ignore older samples, exclude stale drivers from ranking and recheck availability when confirming the match.

## Revision

Ranking produces a candidate. An identity-checked atomic claim creates an assignment. Protect completion and retry with the same identity.
