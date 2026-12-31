{"id": "mc-logging", "p": "lld", "g": "Machine coding", "title": "Logging", "level": "Intermediate", "tags": ["Build a logger with predictable overload behavior", "Machine coding"], "prerequisites": "Severity ordering, sinks and bounded queues", "related": ["pattern-chain", "pattern-decorator"], "sources": {"Architecture :: Apache Log4j": "https://logging.apache.org/log4j/2.x/manual/architecture.html", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Build a logger with predictable overload behavior

A service prints every debugging statement directly to the console and writes the same string to a file. When storage slows, request latencies follow. Moving the work into an unlimited queue improves a short test, but a sustained slowdown grows memory without bound. The design question is what the application promises once the logger cannot keep up.

Define ordered severities Debug, Info and Error. The logger accepts records at Info or above. Each accepted record is an immutable snapshot of its level, sequence number and message. A bounded first-in, first-out queue holds two records here. A full queue rejects the newest accepted-level record and increments a drop counter. Filtered records do not count as overload drops. The caller can inspect both the status and the counter.

## Separate acceptance from delivery

A producer performs the threshold check before allocating a record. A consumer peeks at the oldest pending record, submits it to a sink and removes it only on confirmation. The exercise uses an in-memory output stream and explicit flush steps for reproducible tests. A worker thread would need a synchronized queue and lifecycle control, including a shutdown deadline.

```dot
"Producer" -> "Severity threshold"
"Severity threshold" -> "Filtered" [label="below"]
"Severity threshold" -> "Queue has space?" [label="eligible"]
"Queue has space?" -> "Count dropped record" [label="no"]
"Queue has space?" -> "FIFO buffer" [label="yes"]
"FIFO buffer" -> "Sink acknowledges" -> "Remove front"
```

## Worked example

Debug noise is filtered. Info start and Error disk fill the queue. A third eligible event is dropped. A failed first flush must preserve start at the head. A successful flush frees space, and the next accepted message receives sequence 3. The trace must remain start, disk, recovered. The drop counter is one.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <deque>
#include <string>
#include <iostream>
#include <cassert>
#include <functional>
using namespace std;
enum class Level { Debug,Info,Error };
struct Record { int seq; Level level; string text; };
class Logger {
    deque<Record> q;
    int next=1,lost=0;
public:
    bool log(Level level,string text){
        if(level<Level::Info) return false;
        if(q.size()==2){ ++lost; return false; }
        q.push_back({next++,level,text}); return true;
    }
    bool flushOne(const function<bool(const Record&)>& sink){
        if(q.empty() || !sink(q.front())) return false;
        q.pop_front(); return true;
    }
    int dropped() const { return lost; }
};
int main(){
    Logger l;
    l.log(Level::Debug,"noise"); l.log(Level::Info,"start");
    l.log(Level::Error,"disk"); l.log(Level::Info,"extra");
    bool failed=l.flushOne([](const Record&){return false;});
    assert(!failed && l.dropped()==1);
    auto sink=[](const Record& r){ cout << r.seq << " " << r.text << "\n"; return true; };
    l.flushOne(sink); l.log(Level::Info,"recovered");
    while(l.flushOne(sink)) {}
    cout << "dropped " << l.dropped() << "\n";
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.ArrayDeque;
import java.util.function.Predicate;
public class Plan {
    enum Level { DEBUG,INFO,ERROR }
    record Row(int seq,Level level,String text){}
    final ArrayDeque<Row> q=new ArrayDeque<>();
    int next=1,lost;
    boolean log(Level level,String text){
        if(level.compareTo(Level.INFO)<0) return false;
        if(q.size()==2){lost++; return false;}
        q.addLast(new Row(next++,level,text)); return true;
    }
    boolean flushOne(Predicate<Row> sink){
        if(q.isEmpty() || !sink.test(q.peek())) return false;
        q.removeFirst(); return true;
    }
    public static void main(String[] args){
        Plan l=new Plan();
        l.log(Level.DEBUG,"noise"); l.log(Level.INFO,"start");
        l.log(Level.ERROR,"disk"); l.log(Level.INFO,"extra");
        boolean failed=l.flushOne(r->false);
        assert !failed && l.lost==1;
        Predicate<Row> sink=r->{System.out.println(r.seq()+" "+r.text());return true;};
        l.flushOne(sink); l.log(Level.INFO,"recovered");
        while(l.flushOne(sink)){}
        System.out.println("dropped "+l.lost);
    }
}
```

```text
1 start
2 disk
3 recovered
dropped 1
```

## Reading the result

The failed delivery returns false without popping the record. A more expressive result should distinguish empty from failed so a worker can decide whether to sleep or retry. The exercise has one non-reentrant consumer and uses small bounded messages. Queue operations are amortized constant time, but copying or writing m bytes costs O(m). A record-count limit alone cannot bound memory if payload size is unrestricted.

In production cap payload size, redact sensitive fields before enqueueing and use a separate metric for drops. Logging the drop inside the overloaded queue can cause recursion. A priority lane or synchronous fallback may be justified for critical records. Decide deliberately whether blocking a request is acceptable. This best-effort design is insufficient for a required durable audit trail.

## Interview questions

### Why separate severity filtering from queue overflow?

The first is configured suppression. The second is loss caused by insufficient capacity. Combining them obscures whether the pipeline is healthy.

### What if the sink writes a record and then reports failure?

Retrying can deliver a duplicate. Use a stable event ID when the destination needs deduplication, or document at-least-once behavior.

### How do you add concurrent producers?

Use a bounded thread-safe queue, assign sequence numbers in the same ordering boundary as successful insertion and avoid holding a producer lock while performing slow sink I/O.

## Revision

Specify filter policy, capacity, delivery acknowledgement and failure behavior. Test filtered, full, failed and recovered paths separately.
