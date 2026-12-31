{"id": "mc-notifications", "p": "lld", "g": "Machine coding", "title": "Notifications", "level": "Advanced", "tags": ["Deliver one reminder through independent channels", "Machine coding"], "prerequisites": "Queues, retries and observer callbacks", "related": ["mc-logging", "pattern-observer"], "sources": {"Coder Army · Notification System": "https://www.youtube.com/watch?v=t-4r2AsJz_Q", "LLD repository · lecture 14": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2014", "Transactional outbox pattern - AWS Prescriptive Guidance": "https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html"}, "date": "2026-12-31"}

## Deliver one reminder through independent channels

An appointment moves from Monday to Tuesday. Email accepts the update immediately. The push service accepts it too, but its reply times out. A loop that restarts from the first channel on every error sends two emails. A single sent flag on the appointment has the opposite failure. Mark it after email and a crash can lose the push entirely.

Start by distinguishing a business event, a delivery and an attempt. An event names one change to an appointment. A delivery is the obligation to inform one recipient through one channel about that change. Each network call for that delivery is an attempt. Give all attempts the same delivery key. A further reschedule needs a new event ID even if the appointment ID stays constant.

## Who owns the retry decision

The application commits the business change and an outbox row together. A dispatcher reads committed rows, evaluates subscriptions and creates delivery records with unique keys. A worker checks consent again before contacting a channel. The adapter translates an acknowledgement, temporary error or permanent rejection into a state transition. The example begins at the worker and uses a fake provider that remembers accepted keys. Acknowledgement means provider acceptance. It says nothing about a human opening the message.

Keep payload and destination stable for a given key. In this exercise an integer names the immutable event including its recipient, and the channel completes the key. A provider deduplication window must extend beyond the last possible retry for this contract to hold.

```dot
"Appointment + outbox" -> "Dispatch event 42"
"Dispatch event 42" -> {"Email 42" "Push 42"}
"Email 42" -> "Accepted"
"Push 42" -> "Reply lost" -> "Retry same key" -> "Accepted"
```

## Worked example

Create both deliveries for event 42. The provider stores two keys after attempt one. Only email has a confirmed receipt locally. A retry of push finds the existing provider record and returns its receipt. Another attempt to send email stops at the local terminal state. The totals are three provider calls, two accepted keys and two confirmed deliveries. A gateway that ignores the key could have sent a third message.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <map>
#include <set>
#include <string>
#include <cassert>
using namespace std;
using Key = pair<int,string>;
struct Provider {
    set<Key> accepted;
    int calls=0;
    bool send(Key k, bool loseReply){
        ++calls;
        accepted.insert(k);
        return !loseReply;
    }
};
class Worker {
    map<Key,int> attempts;
    set<Key> done;
public:
    bool deliver(Provider& p, Key k, bool loseReply){
        if(done.count(k)) return true;
        if(attempts[k]>=3) return false;
        ++attempts[k];
        if(!p.send(k,loseReply)) return false;
        done.insert(k);
        return true;
    }
    int confirmed() const {return done.size();}
};
int main(){
    Provider p;
    Worker w;
    Key mail{42,"email"}, push{42,"push"};
    w.deliver(p,mail,false);
    bool first=w.deliver(p,push,true);
    assert(!first && w.confirmed()==1);
    w.deliver(p,push,false);
    w.deliver(p,mail,false);
    cout<<p.calls<<" "<<p.accepted.size()<<" "<<w.confirmed()<<"\n";
    Key other{43,"push"};
    for(int i=0;i<5;i++) w.deliver(p,other,true);
    assert(p.calls==6 && w.confirmed()==2);
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.*;
public class Plan {
    record Key(int event,String channel){}
    static class Provider {
        Set<Key> accepted=new HashSet<>();
        int calls;
        boolean send(Key k,boolean lost){
            calls++;
            accepted.add(k);
            return !lost;
        }
    }
    Map<Key,Integer> attempts=new HashMap<>();
    Set<Key> done=new HashSet<>();
    boolean deliver(Provider p,Key k,boolean lost){
        if(done.contains(k)) return true;
        if(attempts.getOrDefault(k,0)>=3) return false;
        attempts.merge(k,1,Integer::sum);
        if(!p.send(k,lost)) return false;
        done.add(k);
        return true;
    }
    public static void main(String[] args){
        var p=new Provider();
        var w=new Plan();
        var mail=new Key(42,"email");
        var push=new Key(42,"push");
        w.deliver(p,mail,false);
        boolean first=w.deliver(p,push,true);
        assert !first && w.done.size()==1;
        w.deliver(p,push,false);
        w.deliver(p,mail,false);
        System.out.println(p.calls+" "+p.accepted.size()+" "+w.done.size());
        for(int i=0;i<5;i++) w.deliver(p,new Key(43,"push"),true);
        assert p.calls==6 && w.done.size()==2;
    }
}
```

```text
3 2 2
```

## Reading the result

The unknown result after a timeout is deliberate. The final test loses three replies for another event. The limit stops further calls even though the fake provider has the event. Move such a record to reconciliation, where a receipt lookup or operator can resolve it. A permanently invalid address should stop immediately. Schedule temporary failures with bounded backoff and jitter outside the worker.

For d delivery keys and bounded channel names each attempt costs O(log d) with ordered maps or expected O(1) with hash tables. State is O(d) until retention expires. In production store attempts durably and claim work with a lease. A unique row prevents two dispatchers inserting the same obligation. A lease alone cannot prevent a slow worker from calling the provider after expiry. Provider deduplication closes that gap.

## Interview questions

### Why include the channel in the key?

Email and push each owe a distinct delivery. Sharing one key lets an email receipt suppress an unrelated push.

### What if the new reminder overtakes an old one?

Carry an appointment version and reject obsolete pending work at dispatch. An already delivered message may need an explicit correction. Preserve ordering per appointment when every change must be seen.

### Can a local transaction guarantee exactly one external email?

A crash between provider acceptance and local confirmation leaves identical local evidence for two different external outcomes. Use a provider key or queryable receipt. Without either, choose a duplicate or loss policy explicitly and monitor uncertain deliveries.

## Revision

Identify the obligation, freeze its payload, retry with the original identity and track unresolved outcomes separately from rejections.
