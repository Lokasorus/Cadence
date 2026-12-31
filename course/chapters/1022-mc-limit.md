{"id": "mc-limit", "p": "lld", "g": "Machine coding", "title": "Rate limiter", "level": "Intermediate", "tags": ["Preserve fractional refill credit in a token bucket", "Machine coding"], "prerequisites": "Integer time arithmetic and state transitions", "related": ["mc-logging", "strategy"], "sources": {"Build 5 Rate Limiters with Redis: Algorithm Comparison Guide": "https://redis.io/learn/howtos/ratelimiting", "IETF · RFC 9110": "https://www.rfc-editor.org/rfc/rfc9110.html"}, "date": "2026-12-31"}

## Preserve fractional refill credit in a token bucket

A report endpoint can sustain two requests per second for a tenant, yet a dashboard opens three panels together. A rigid one-request-at-a-time gate makes the dashboard unnecessarily slow. A fixed counter per second allows traffic to cluster around a boundary. A token bucket gives an explicit answer to both product questions. Its capacity bounds an immediate burst and its refill rate controls sustained admission.

Start full. A request spends one token if available. Elapsed time adds tokens up to capacity. Rejected requests spend nothing. A client may use the returned delay to decide when to try again. This is an admission decision, with no queue or promise that the next caller will succeed. Store one bucket per authenticated tenant and operation class if the limits are independent.

## Choose units that keep the remainder

A common bug floors the elapsed time to whole seconds, then overwrites the timestamp on every request. A caller polling every 100 ms can prevent replenishment indefinitely. Use thousandths of a token. For a rate of r whole tokens per second, one millisecond earns r such units. The price is 1000. Compute waiting time by rounding the missing units divided by r upward.

The exercise fixes capacity at three and rate at two. All timestamps are nonnegative milliseconds from one monotonic clock. Reject reversals. Limit elapsed time to the time required to fill an empty bucket before multiplying. Additional idle time has no value once the bucket is full.

```dot
"Elapsed ms" -> "Add 2 units per ms"
"Add 2 units per ms" -> "Clamp to 3000"
"Clamp to 3000" -> "At least 1000?"
"At least 1000?" -> "Spend 1000" [label="yes"]
"At least 1000?" -> "Return delay" [label="no"]
```

## Worked example

Spend all three tokens at time zero. At 100 ms there are 200 units and the caller must wait 400 ms. Poll again at 499 ms. The 399 new milliseconds contribute 798 units. The balance of 998 is two short, so one more millisecond suffices. At 500 ms admit the next request. A second simultaneous request sees zero credit and waits 500 ms.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <algorithm>
#include <iostream>
#include <stdexcept>
#include <cassert>
using namespace std;
class Bucket {
    long long last=0,units=3000;
public:
    long long waitMs(long long now){
        if(now<last) throw invalid_argument("clock");
        long long gap=min(1500LL,now-last);
        units=min(3000LL,units+2*gap);
        last=now;
        if(units<1000) return (1000-units+1)/2;
        units-=1000;
        return 0;
    }
};
int main(){
    Bucket b;
    for(int t:{0,0,0,100,499,500,500})
        cout<<b.waitMs(t)<<"\n";
    try {b.waitMs(499); assert(false);}
    catch(const invalid_argument&){}
    for(int i=0;i<3;i++){
        auto delay=b.waitMs(9000);
        assert(delay==0);
    }
    assert(b.waitMs(9000)==500);
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
public class Plan {
    long last,units=3000;
    synchronized long waitMs(long now){
        if(now<last) throw new IllegalArgumentException("clock");
        long gap=Math.min(1500L,now-last);
        units=Math.min(3000L,units+2*gap);
        last=now;
        if(units<1000) return (1000-units+1)/2;
        units-=1000;
        return 0;
    }
    public static void main(String[] args){
        Plan b=new Plan();
        for(int t:new int[]{0,0,0,100,499,500,500})
            System.out.println(b.waitMs(t));
        try {b.waitMs(499); throw new AssertionError();}
        catch(IllegalArgumentException expected){}
        for(int i=0;i<3;i++){
            long delay=b.waitMs(9000);
            assert delay==0;
        }
        assert b.waitMs(9000)==500;
    }
}
```

```text
0
0
0
400
1
0
500
```

## Reading the result

Zero means admitted. Each positive number is the earliest possible wait in milliseconds if nobody spends the next credit. The assertions after a long idle period establish that excess time cannot buy a fourth immediate request. Over an interval of t seconds even a full starting bucket can supply at most 3 + 2t requests. This permits more than two in some one-second windows. Use a sliding log when the requirement is a hard count in every moving interval.

Time and space are O(1) per bucket. A registry costs O(active identities). Remove an idle bucket only after it could have become full. Make lookup, refill and debit safe against concurrent removal. Java synchronizes one instance. The C++ object expects a single owner or external lock. In a concurrent implementation sample the clock inside the same critical section to prevent stale readings.

## Interview questions

### Why return a wait instead of sleeping?

Blocking the request thread wastes scarce workers under overload. A client can defer work or fail fast. Round up when converting milliseconds to an HTTP Retry-After delay in seconds.

### How does a costly export fit?

Assign a price proportional to work and compare the balance against that price. Reject a price larger than capacity as impossible or route it to a separate job queue.

### What changes with four API replicas?

Four full local buckets can admit twelve immediate requests and eight per second thereafter. Route a tenant to one owner, use an atomic shared operation, or partition the quota. Define behavior during owner failure and measure denials by operation class.

## Revision

Capacity purchases bursts. Rate replenishes credit. Preserve partial tokens and serialize the entire decision.
