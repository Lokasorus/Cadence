{"id": "mc-scheduler", "p": "lld", "g": "Machine coding", "title": "Scheduler", "level": "Advanced", "tags": ["Invalidate old deadlines when a job is rescheduled", "Machine coding"], "prerequisites": "Priority queues, ordered keys and cancellation", "related": ["mc-limit", "pattern-command"], "sources": {"ScheduledThreadPoolExecutor (Java SE 17 & JDK 17)": "https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/concurrent/ScheduledThreadPoolExecutor.html", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Invalidate old deadlines when a job is rescheduled

A student schedules an export at minute five, cancels it, then schedules a replacement with the same name at minute nine. A heap containing the old entry still wakes at five. If the scheduler checks only whether the name exists, it runs the replacement four minutes early. A unique submission number distinguishes the two lifetimes.

Implement a single dispatcher with schedule, cancel and drain-due operations. Give each submission an increasing ticket. Submitting a live name replaces it. Cancellation removes the live mapping and reports whether anything changed. At each drain take jobs whose deadline is at most the supplied time. Break equal deadlines by submission order. The dispatcher emits job names as its observable action. The clock is supplied by the test so we can examine exact boundaries without sleeping.

## Separate the ordering index from authority

A min-heap orders triples of deadline, ticket and name. A second index maps a live name to its current ticket. Old heap entries are harmless if every removal checks both identity and generation. Treat a mismatch as garbage. For a valid match remove the live mapping before handing off the command. This defines the point after which cancellation can no longer prevent execution.

Direct heap deletion requires a position index updated on every swap. Lazy deletion avoids maintaining that index but retains cancelled work until a later cleanup. For workloads with frequent replacements and long delays, consider an ordered set with handles or periodically rebuild from live records.

```dot
"Heap head" -> "Due now?"
"Due now?" -> "Wait" [label="no"]
"Due now?" -> "Pop ticket" [label="yes"]
"Pop ticket" -> "Compare live ticket"
"Compare live ticket" -> "Discard" [label="stale"]
"Compare live ticket" -> "Claim and emit" [label="same"]
```

## Worked example

Submit export at 5 with ticket 1. Replace it at 9 with ticket 2 and add digest at 9 with ticket 3. Cancel a fourth job due at 6. At time 8 the heap discards tickets 1 and 4. At time 9 export precedes digest even though digest sorts first alphabetically. A second drain at 9 is empty because both valid claims consumed their tickets.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <queue>
#include <tuple>
#include <vector>
#include <functional>
#include <map>
#include <string>
#include <iostream>
#include <cassert>
using namespace std;
class Scheduler {
    using Job=tuple<int,long long,string>;
    priority_queue<Job,vector<Job>,greater<Job>> heap;
    map<string,long long> live;
    long long serial=0;
public:
    void schedule(string name,int due){
        live[name]=++serial;
        heap.emplace(due,serial,name);
    }
    bool cancel(string name){return live.erase(name)>0;}
    vector<string> drain(int now){
        vector<string> out;
        while(!heap.empty() && get<0>(heap.top())<=now){
            auto j=heap.top(); heap.pop();
            auto it=live.find(get<2>(j));
            if(it==live.end() || it->second!=get<1>(j)) continue;
            out.push_back(it->first);
            live.erase(it);
        }
        return out;
    }
};
int main(){
    Scheduler s;
    s.schedule("export",5); s.schedule("export",9);
    s.schedule("digest",9); s.schedule("trash",6);
    s.cancel("trash");
    cout<<s.drain(8).size()<<"\n";
    for(auto name:s.drain(9)) cout<<name<<"\n";
    assert(s.drain(9).empty() && !s.cancel("digest"));
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.*;
public class Plan {
    record Job(int due,long ticket,String name){}
    PriorityQueue<Job> heap=new PriorityQueue<>(
        Comparator.comparingInt(Job::due).thenComparingLong(Job::ticket));
    Map<String,Long> live=new HashMap<>();
    long serial;
    void schedule(String name,int due){
        live.put(name,++serial);
        heap.add(new Job(due,serial,name));
    }
    boolean cancel(String name){return live.remove(name)!=null;}
    List<String> drain(int now){
        List<String> out=new ArrayList<>();
        while(!heap.isEmpty() && heap.peek().due()<=now){
            Job j=heap.remove();
            if(live.remove(j.name(),j.ticket())) out.add(j.name());
        }
        return out;
    }
    public static void main(String[] args){
        Plan s=new Plan();
        s.schedule("export",5); s.schedule("export",9);
        s.schedule("digest",9); s.schedule("trash",6);
        s.cancel("trash");
        System.out.println(s.drain(8).size());
        s.drain(9).forEach(System.out::println);
        assert s.drain(9).isEmpty() && !s.cancel("digest");
    }
}
```

```text
0
export
digest
```

## Reading the result

The leading zero demonstrates that a live name alone cannot authorize an old heap entry. Java's conditional removal compares both fields. C++ performs the same check explicitly. Both examples assume a single event loop and a ticket counter that cannot wrap during the exercise.

With h heap entries, scheduling costs O(log(h+1)). Cancelling costs O(log(h+1)) using the tree map or expected constant time using the hash map. Removing k due entries costs O(k log(h+1)) including stale ones. Storage is O(h) even when few jobs are live. Record heap length, live count and lateness separately. A large stale fraction can explain long pauses at the dispatcher.

## Interview questions

### How does a sleeping dispatcher notice earlier work?

Signal a condition variable when an insertion moves the earliest deadline forward. Recheck the head and time in a loop after every wakeup. Run user callbacks outside the queue lock.

### Does cancelling a running job undo its effects?

No. Expose a cooperative cancellation token and define checkpoints. Already committed effects may need compensation. Distinguish cancellation before claim from a request to stop after claim.

### How do you survive a crash after claim?

Persist an execution record with a lease, recover expired claims and make the command idempotent by execution ID. If a callback succeeded just before the crash, a retry needs a way to recognize its effect.

## Revision

The heap decides which ticket to examine. The live index decides whether that ticket may still run. Test replacement, cancellation and equal deadlines independently.
