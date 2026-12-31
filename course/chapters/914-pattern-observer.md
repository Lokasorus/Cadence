{"id": "pattern-observer", "p": "lld", "g": "Design patterns", "title": "Observer", "level": "Intermediate", "tags": ["Define who receives an event during unsubscription", "Design patterns"], "prerequisites": "Callbacks and subscriber lifetimes", "related": ["lld-memory", "pattern-proxy"], "sources": {"Coder Army · 12 · Observer": "https://www.youtube.com/watch?v=Jpmp4GY8r3Q", "LLD repository · lecture 12": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2012", "Observer": "https://refactoring.guru/design-patterns/observer"}, "date": "2026-12-31"}

## Define who receives an event during unsubscription

When a study session finishes, a timer used to call a statistics panel, a badge calculator and a notification bar directly. Adding a fourth destination forced the timer to depend on another screen. The timer should know how to announce a completion. The application can decide which views listen.

Observer models a one-to-many dependency. A subject keeps registrations and notifies interested observers of a change. The push version below supplies the completed minutes to each callback. A pull design instead tells observers to read a fresh snapshot from the subject. Pushing immutable event data avoids later listeners seeing a newer state if someone modifies the subject while an event is being handled.

## Define delivery before choosing a container

An observer may unsubscribe another observer during a callback. Iterating a live collection while it changes can skip a callback or invalidate an iterator. The contract here takes a snapshot in registration order. Removing B during A's callback affects the next event. B still receives the current event once. A registration ID distinguishes two subscriptions made by the same component.

```dot
"Timer" -> "Snapshot · A then B" [label="25 minutes"]
"Snapshot · A then B" -> "A removes B"
"A removes B" -> "B still receives 25"
"Timer" -> "Next snapshot · A" [label="10 minutes"]
```

## Worked example

Register A then B. On the 25-minute event A unsubscribes B. The snapshot retains B's callback, so the trace includes A25 and B25. The next event contains only A10. Unsubscribing B again has no effect. Neither observer is called for a past event merely because it subscribes later.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <functional>
#include <map>
#include <iostream>
#include <memory>
#include <cassert>
#include <utility>
class Timer {
    using Fn=std::function<void(int)>;
    std::map<int,std::shared_ptr<Fn>> listeners;
    int next=0;
public:
    int on(Fn fn) {
        listeners.emplace(++next,std::make_shared<Fn>(std::move(fn)));
        return next;
    }
    void off(int id) { listeners.erase(id); }
    void finish(int minutes) {
        auto snapshot=listeners;
        for(auto& item:snapshot) (*item.second)(minutes);
    }
};
int main(){
    Timer timer;
    int b=0, calls=0;
    timer.on([&](int m){ std::cout<<"A"<<m<<"\n"; timer.off(b); });
    b=timer.on([&](int m){ ++calls; std::cout<<"B"<<m<<"\n"; });
    timer.finish(25); timer.finish(10);
    assert(calls==1);
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.*;
import java.util.function.IntConsumer;
public class Plan {
    static class Timer {
        final Map<Integer,IntConsumer> listeners=new LinkedHashMap<>();
        int next;
        int on(IntConsumer c){ listeners.put(++next,c); return next; }
        void off(int id){ listeners.remove(id); }
        void finish(int minutes){
            var snapshot=List.copyOf(listeners.values());
            snapshot.forEach(c->c.accept(minutes));
        }
    }
    public static void main(String[] args) {
        Timer t=new Timer();
        int[] b={0}, calls={0};
        t.on(m->{ System.out.println("A"+m); t.off(b[0]); });
        b[0]=t.on(m->{ calls[0]++; System.out.println("B"+m); });
        t.finish(25); t.finish(10);
        assert calls[0]==1;
    }
}
```

```text
A25
B25
A10
```

## Reading the result

A snapshot copies handles to the same callbacks. Mutable callback state therefore survives between events. Snapshot creation costs O(n) time and extra storage for n listeners. Each callback adds its own work. The exercise assumes bounded registration counts, serialized access and handlers that return normally. A throwing handler currently prevents later handlers from running.

For concurrent use protect registration and snapshot capture, then release the lock before invoking external code. A callback can otherwise deadlock by requesting another subscription. Long-lived subjects should provide explicit cancellation or weak subscriptions to avoid retaining closed views. The lifetime of any captured C++ references must cover the final possible callback.

## Interview questions

### Why return a subscription ID instead of searching by callback?

A callable need not support meaningful equality. A stable handle also lets the same listener cancel one of several subscriptions.

### What changes if cancellation must stop an already captured callback?

A snapshot alone is insufficient. Coordinate a live cancellation state and any in-flight invocation, including the case where a callback cancels itself.

### Would this deliver an event to a screen after the process restarts?

No. Registrations and events are local. Durable replay needs stored events or a persisted state snapshot, consumer positions and explicit duplicate handling.

## Revision

Specify ordering, snapshot timing, lifetime, exceptions and reentrancy. Test a listener that changes the subscription list during delivery.
