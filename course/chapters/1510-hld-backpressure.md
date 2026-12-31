{"id": "hld-backpressure", "p": "system", "g": "Messaging", "title": "Backpressure", "level": "Intermediate", "tags": ["Control admission before buffers consume the worker", "Messaging"], "prerequisites": "Producer rates, queues and bounded memory", "related": ["hld-queues", "hld-throughput"], "sources": {"Reactive Streams": "https://www.reactive-streams.org/", "Python · queue": "https://docs.python.org/3/library/queue.html", "Google SRE · Addressing cascading failures": "https://sre.google/sre-book/addressing-cascading-failures/"}, "date": "2027-01-01"}

## Control admission before buffers consume the worker

A phone backup uploads photos faster than a thumbnail worker can resize them. The API accepts every body and keeps it in a process queue. For a while, response latency looks excellent. Then memory use grows, garbage collection stalls and accepted photos disappear on restart. The overload began when input exceeded processing capacity, well before the crash.

Backpressure communicates downstream capacity upstream so production or delivery slows. A bounded queue only limits a local buffer. If every blocked request keeps a large upload and an open connection elsewhere, the pressure has simply moved. Trace from the expensive operation back to the first place that can defer work cheaply. In a pull system the consumer can stop requesting. In a push system issue credits, reject early or persist a limited backlog.

```dot
"Fast upload" -> "Unbounded bodies"
"Unbounded bodies" -> "Memory exhausted"
"Unbounded bodies" -> "Slow resizer"
```

## Budget outstanding bytes and items

A client asks `POST /uploads/reservations` for permission before sending a body. Authenticate the account, validate size and reserve a byte allowance for a bounded time. Return a retry delay when full. Store accepted objects durably and enqueue `job(id,owner,reference,bytes)`. A worker requests enough references to fit its decode budget and releases credit after completion or safe handoff. `GET /uploads/{id}` reports progress from durable job state.

A credit is permission for additional outstanding work. Keep pending plus executing work within the reserved capacity. If each decoder may expand a compressed image many times, bound decoded dimensions as well. A slow client must not hold unused credit forever. Expire reservations and fence late uploads. Give each tenant a fair share before offering spare capacity.

```dot
"Client" -> "Admission"
"Admission" -> "Retry later" [label="full"]
"Admission" -> "Bounded work" [label="credit"]
"Bounded work" -> "Resize"
"Resize" -> "Admission" [label="release"]
```

## Worked example

At 120 images/s of 2 MB each the network sees 240 MB/s. Workers completing 90/s leave 30/s outstanding. A 600-image buffer buys only 20 seconds and holds 1.2 GB compressed. Persisting 300-byte references reduces the queue payload to 180 KB but still requires storage for the objects. If steady traffic falls to 60/s the full queue takes 20 more seconds to drain.

The program uses a pull iterator, a byte window and an item limit. Capacity is measured in MiB. The next item waits at the source until the sink returns space. An oversized item is rejected explicitly so it cannot block the stream forever.

## Implementation

Save as `hld-backpressure.py` and run `python hld-backpressure.py` with Python 3.11 or newer.

```python
from collections import deque

def transfer(sizes, budget, slots):
    if budget <= 0 or slots <= 0:
        raise ValueError("capacity")
    pending = deque()
    used = 0
    for item, size in enumerate(sizes):
        if not 0 < size <= budget:
            print("reject", item)
            continue
        while len(pending) >= slots or used + size > budget:
            key, amount = pending.popleft()
            used -= amount
            yield key
        pending.append((item, size))
        used += size
        assert used <= budget and len(pending) <= slots
        print("admit", item, "reserved", used)
    while pending:
        yield pending.popleft()[0]

finished = []
for key in transfer([3, 2, 4, 7, 1, 1], 6, 2):
    finished.append(key)
    print("finished", key)
assert finished == [0, 1, 2, 4, 5]
```

```text
admit 0 reserved 3
admit 1 reserved 5
finished 0
admit 2 reserved 6
reject 3
finished 1
admit 4 reserved 5
finished 2
admit 5 reserved 2
finished 4
finished 5
```

## Reading the result

The first two items occupy five units. The four-unit item waits for item zero, then fits exactly with item one. The seven-unit item can never fit. The final one-unit items also exercise the count limit. Each admitted item enters and leaves the deque once, giving linear work and space bounded by slots. The synchronous consumer finishes before requesting again. An asynchronous implementation must release credit on completion, including cancellation cleanup.

Track reserved bytes, saturation duration, reject rate and oldest accepted age. A retry storm can erase the benefit of early rejection. Send a realistic delay and add randomness to client retries. Dropping intermediate telemetry is reasonable when only the latest sample matters. A promised backup needs durable acceptance or a clear refusal.

## Interview questions

### Why can a larger queue worsen response time?

It admits more work ahead of each new item without increasing the completion rate. Measure time to completion alongside acceptance latency.

### When should a streaming consumer request more records?

Replenish credit as processing frees capacity, accounting for records already requested but still in transit. Small batches reduce overshoot while larger ones reduce request overhead.

### What if the producer cannot slow down?

Establish an explicit loss or retention policy at ingestion. Spill within a finite disk budget, aggregate disposable samples or reject new work before promising delivery.

## Revision

Locate the bottleneck, calculate how long the buffer lasts and propagate capacity upstream. Limit bytes, slots and time held independently.
