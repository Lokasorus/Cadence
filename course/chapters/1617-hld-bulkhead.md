{"id": "hld-bulkhead", "p": "system", "g": "Distributed systems", "title": "Bulkheads", "level": "Intermediate", "tags": ["Reserve capacity for essential requests", "Distributed systems"], "prerequisites": "Concurrency, queueing and deadline management", "related": ["hld-backpressure", "hld-breaker", "hld-pool"], "sources": {"Azure Architecture Center · Bulkhead": "https://learn.microsoft.com/en-us/azure/architecture/patterns/bulkhead", "Google SRE · Addressing cascading failures": "https://sre.google/sre-book/addressing-cascading-failures/"}, "date": "2027-01-01"}

## Reserve capacity for essential requests

A document app uses a shared pool of ten outbound connections. Slow preview generation occupies all ten. Saving an edit then times out despite a healthy storage service. The save path shares a scarce local resource with a failing feature. Improving storage availability alone cannot prevent that failure.

A bulkhead partitions capacity so a problem in one workload has a limited effect on another. The partition can be a semaphore, thread pool, connection pool, process, node group or region. Its usefulness depends on the resource actually exhausted. A separate thread pool still contends for a shared database connection, and separate processes on one host can still run out of memory together.

```dot
"Preview jobs" -> "Shared pool of ten"
"Save requests" -> "Shared pool of ten"
"Shared pool of ten" -> "All slots occupied"
"All slots occupied" -> "Save deadline lost"
```

## Protect the boundary where work is admitted

The server classifies `PUT /documents/D` as a save and `GET /documents/D/preview` as optional work after verifying document permissions. Clients cannot choose their own priority. Define `pool(class,limit,inUse,queueLimit)` and acquire before expensive decoding or connection checkout. A preview can return a pending status when a durable job exists or a clear busy response when no work was accepted. Preserve a save operation ID for retries.

Start with six preview permits and four save permits. Reject immediately on saturation in this example. A short bounded wait can absorb small bursts if deadlines allow. Always release on success, exception and cancellation. If one task needs two resources, establish a consistent acquisition order and avoid holding one indefinitely while waiting for the other.

```dot
"Preview" -> "Six permits"
"Six permits" -> "Preview backend"
"Save" -> "Four permits"
"Four permits" -> "Storage"
"Six permits" -> "Busy response" [label="full"]
```

## Worked example

At 30 saves/s with 80 ms mean service time, expected concurrency is 2.4. Four slots provide some headroom but give no tail-latency guarantee. Preview requests at 12/s and 500 ms mean time consume six slots on average. A slowdown to two seconds would require 24 slots to keep up. The cap bounds active previews to six and reduces their theoretical completion rate to three/s. At 4 MB working memory each, active preview buffers occupy up to 24 MB. Returning 300 KB each at 12/s would require 3.6 MB/s.

The program uses real asynchronous tasks. A gate holds every preview permit without timing assumptions. A save proceeds while the preview pool is full. One cancelled task must return its slot.

## Implementation

Save as `hld-bulkhead.py` and run `python hld-bulkhead.py` with Python 3.11 or newer.

```python
import asyncio
from contextlib import asynccontextmanager

class Pool:
    def __init__(self, size):
        self.free = asyncio.Queue(maxsize=size)
        for i in range(size):
            self.free.put_nowait(i)

    @asynccontextmanager
    async def enter(self):
        slot = self.free.get_nowait()
        try:
            yield slot
        finally:
            self.free.task_done()
            self.free.put_nowait(slot)

async def main():
    previews, saves = Pool(6), Pool(4)
    gate = asyncio.Event()
    full = asyncio.Event()

    async def preview():
        async with previews.enter():
            if previews.free.empty():
                full.set()
            await gate.wait()

    jobs = [asyncio.create_task(preview()) for _ in range(6)]
    await asyncio.wait_for(full.wait(), timeout=3)
    try:
        async with previews.enter():
            raise AssertionError("overbooked")
    except asyncio.QueueEmpty:
        print("preview busy")
    async with saves.enter():
        print("save admitted")
    jobs[0].cancel()
    gate.set()
    results = await asyncio.gather(*jobs, return_exceptions=True)
    assert isinstance(results[0], asyncio.CancelledError)
    assert results[1:] == [None] * 5
    print("available", previews.free.qsize(), saves.free.qsize())

asyncio.run(main())
```

```text
preview busy
save admitted
available 6 4
```

## Reading the result

The seventh preview cannot acquire a token. Storage still admits the save. The context manager returns permits during cancellation as well as normal completion. Operations on the local token queue take constant time. Token storage is linear in configured permits. This event-loop implementation assumes one process. Twenty processes with six permits each can still place 120 requests on a shared backend.

Measure active permits, refusals, per-class latency and downstream saturation. Strict isolation strands capacity during quiet periods. A small shared pool above guaranteed reservations can improve utilization if optional tasks cannot consume the protected minimum. For CPU or memory faults, process or host separation may offer stronger isolation.

## Interview questions

### How does a bulkhead differ from a circuit breaker?

A bulkhead limits concurrent resource use even for healthy calls. A breaker observes failure history and temporarily refuses calls to a troubled dependency.

### Why avoid an unbounded waiting queue behind a semaphore?

Waiting requests still retain memory and deadlines. Overload becomes hidden backlog and work may execute after the caller has gone.

### How should capacity be divided across replicas?

Start from safe aggregate downstream concurrency, reserve essential traffic and allocate per-instance budgets using expected replica count. Recalculate during autoscaling or enforce a shared upper limit.

## Revision

Identify the shared resource, protect critical permits and bound waiting. Exercise cancellation and verify the intended isolation under actual saturation.
