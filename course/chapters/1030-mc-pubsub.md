{"id": "mc-pubsub", "p": "lld", "g": "Machine coding", "title": "Pub/sub", "level": "Advanced", "tags": ["Let subscribers progress at independent speeds", "Machine coding"], "prerequisites": "Append-only logs, offsets and observer callbacks", "related": ["pattern-observer", "mc-notifications"], "sources": {"Pub/Sub Architecture - GeeksforGeeks": "https://www.geeksforgeeks.org/system-design/what-is-pub-sub/", "Coder Army · 12 · Observer": "https://www.youtube.com/watch?v=Jpmp4GY8r3Q", "LLD repository · lecture 12": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2012"}, "date": "2026-12-31"}

## Let subscribers progress at independent speeds

A campus events service publishes room changes. The calendar updater is fast and the reminder worker is occasionally offline. A shared queue whose first consumer removes each message would distribute the work between them. Both applications actually need every change. Calling both handlers synchronously also couples publishing latency to the slower consumer.

Design one ordered topic with an append-only log and one cursor per durable subscription. Publish appends a payload and returns its zero-based offset. A subscription begins at the earliest retained event. Registering an existing name preserves its progress. Poll returns the next unacknowledged offset, or minus one if there is no available record. Acknowledge advances only the matching cursor and only for an existing next record.

## A cursor is the next obligation

A cursor of two means the subscriber has acknowledged offsets zero and one. Polling leaves the cursor unchanged so a crash before acknowledgement allows another attempt. A repeated acknowledgement for zero cannot consume one. The API assumes one active consumer per subscription and in-order processing. It permits repeated reads of the same event. A production broker can also bind an acknowledgement to a lease or delivery token.

The log stores one copy of each event. A slow subscriber retains a claim on history without blocking another subscriber's delivery. This shifts the problem to retention. The exercise keeps the entire log. An actual service needs a bound and a policy when a subscriber falls behind.

```dot
"Publish" -> "Log: 0 then 1"
"Log: 0 then 1" -> "Calendar reads 0"
"Log: 0 then 1" -> "Reminder reads 0"
"Calendar reads 0" -> "Ack 0 / next 1"
"Reminder reads 0" -> "No ack / retry 0"
```

## Worked example

Register calendar and reminders. Publish hall and lab at offsets zero and one. Both poll zero. Calendar acknowledges zero and rejects a duplicate acknowledgement for zero. It can now read lab while reminders still reads hall. Register reminders again to simulate reconnect. Its unread event must remain available. After calendar acknowledges one it sees an empty result even though reminders still has two obligations.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <map>
#include <vector>
#include <string>
#include <cassert>
using namespace std;
class Topic {
    vector<string> log;
    map<string,int> next;
public:
    void subscribe(string name){next.emplace(name,0);}
    int publish(string event){
        log.push_back(event);
        return int(log.size())-1;
    }
    int poll(string name) const {
        int n=next.at(name);
        return n<int(log.size())?n:-1;
    }
    string payload(int n) const {return log.at(n);}
    bool ack(string name,int n){
        if(n<0 || poll(name)!=n) return false;
        ++next.at(name);
        return true;
    }
};
int main(){
    Topic t;
    t.subscribe("cal"); t.subscribe("rem");
    t.publish("hall"); t.publish("lab");
    cout<<t.poll("cal")<<" "<<t.poll("rem")<<"\n";
    t.ack("cal",0);
    assert(!t.ack("cal",0));
    t.subscribe("rem");
    cout<<t.payload(t.poll("cal"))<<" "<<t.payload(t.poll("rem"))<<"\n";
    t.ack("cal",1);
    cout<<t.poll("cal")<<" "<<t.poll("rem")<<"\n";
    t.subscribe("cal");
    assert(t.poll("cal")==-1 && !t.ack("rem",1));
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.*;
public class Plan {
    List<String> log=new ArrayList<>();
    Map<String,Integer> next=new HashMap<>();
    void subscribe(String name){next.putIfAbsent(name,0);}
    int publish(String event){
        log.add(event);
        return log.size()-1;
    }
    int poll(String name){
        if(!next.containsKey(name)) throw new IllegalArgumentException();
        int n=next.get(name);
        return n<log.size()?n:-1;
    }
    String payload(int n){return log.get(n);}
    boolean ack(String name,int n){
        if(n<0 || poll(name)!=n) return false;
        next.put(name,n+1);
        return true;
    }
    public static void main(String[] args){
        Plan t=new Plan();
        t.subscribe("cal"); t.subscribe("rem");
        t.publish("hall"); t.publish("lab");
        System.out.println(t.poll("cal")+" "+t.poll("rem"));
        t.ack("cal",0);
        assert !t.ack("cal",0);
        t.subscribe("rem");
        System.out.println(t.payload(t.poll("cal"))+" "+t.payload(t.poll("rem")));
        t.ack("cal",1);
        System.out.println(t.poll("cal")+" "+t.poll("rem"));
        t.subscribe("cal");
        assert t.poll("cal")==-1 && !t.ack("rem",1);
    }
}
```

```text
0 0
lab hall
-1 0
```

## Reading the result

The last line shows two independent positions. Unknown subscription names cause an exception on poll. An empty result for a known name is ordinary. The assertions also catch a reconnect that resets a completed subscription and an acknowledgement that jumps over an unread record.

Appending costs amortized O(1) for bounded payloads. Cursor access costs O(log s) in the tree or expected O(1) with hashing for s subscriptions. Space is O(events + subscriptions) plus payload bytes. Keep offsets within the example's integer range. A durable version needs persistent offsets and log writes, concurrency control over cursor advancement and a recovery policy for uncommitted consumer effects. Track lag and oldest unread age per subscription.

## Interview questions

### Can two workers share one subscription?

They can compete for its work if the broker assigns exclusive partitions or leases. Two independent subscribers each get the full stream. The single-consumer fixture does not coordinate competing workers.

### When can old records be deleted?

Records below the smallest next offset are acknowledged by every current subscription. Keep extra history if replay is promised. Preserve absolute offsets when trimming and define where new subscribers start.

### What happens if processing succeeds but acknowledgement fails?

The same event can return. Record the event identity and application update together when possible. For external effects use an idempotency key and reconcile ambiguous outcomes before advancing.

## Revision

Share the ordered records, isolate subscriber progress and advance only a valid next offset. Delivery retries require consumer-side duplicate handling.
