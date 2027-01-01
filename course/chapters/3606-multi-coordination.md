{"id": "multi-coordination", "p": "ai", "g": "Agentic AI", "title": "Coordination", "level": "Advanced", "tags": ["Coordinate a fan-out and join without waiting forever", "Multi-agent"], "prerequisites": "Async queues and task dependencies", "related": ["multi-distribution", "pattern-parallel", "tool-timeouts"], "sources": {"Python · Async queues": "https://docs.python.org/3/library/asyncio-queue.html", "Python · Coroutines and tasks": "https://docs.python.org/3/library/asyncio-task.html", "Python · Async synchronization primitives": "https://docs.python.org/3/library/asyncio-sync.html"}, "date": "2027-01-01", "module": "Multi-agent"}

## Coordinate a fan-out and join without waiting forever

A coordinator sends a document to a terminology reviewer and an arithmetic reviewer. The writer must wait until both required reviews succeed. Waiting for two messages is insufficient because duplicate deliveries from a single reviewer can satisfy a naive counter.

Define a barrier in terms of expected task identities. A response is useful when it belongs to the current run, names an outstanding assignment and carries a terminal outcome. Progress messages may update a dashboard but should never release the writer. The join policy defines how to react to an error, an absent worker or an optional review.

## Separate progress from completion

One strategy waits for every required result and then merges in a stable order. Another returns as soon as a quorum of interchangeable replicas replies. Quorum is meaningful only when the missing reviewers supplied redundant coverage. A passing vocabulary check cannot replace an arithmetic check.

Give the coordinator one deadline for the join. Restarting that deadline after every duplicate allows an endless stream of irrelevant traffic to postpone a decision. Use structured task ownership so a failed join does not leave forgotten work running.

```dot
"document" -> "terms"
"document" -> "arithmetic"
"terms" -> "join by name"
"arithmetic" -> "join by name"
"join by name" -> "draft" [label="complete"]
"join by name" -> "missing list" [label="timeout"]
```

## Worked example

The terms worker posts twice. The arithmetic worker either completes or waits for an event that never arrives. The coordinator uses an asynchronous queue to collect messages and cancels outstanding work when the join closes. The printed result order follows the assignment list.

## Implementation

Save as `multi-coordination.py` and run `python multi-coordination.py` with Python 3.11 or newer.

```python
import asyncio

async def review(queue, name, blocked):
    if blocked:
        await asyncio.Event().wait()
    value = "consistent" if name == "terms" else str(7 + 5)
    await queue.put((name, value))
    if name == "terms":
        await queue.put((name, value))

async def join(stall):
    required = ("terms", "sum")
    queue = asyncio.Queue(maxsize=3)
    received = {}
    async with asyncio.TaskGroup() as group:
        workers = [group.create_task(review(queue, n, stall and n=="sum"))
                   for n in required]
        try:
            async with asyncio.timeout(0.1 if stall else 3):
                while len(received) < len(required):
                    name, value = await queue.get()
                    if name not in required:
                        continue
                    if received.setdefault(name, value) != value:
                        raise ValueError("conflicting duplicate")
        except TimeoutError:
            pass
        finally:
            for worker in workers:
                worker.cancel()
    missing = [n for n in required if n not in received]
    if missing:
        return "hold", missing
    return "ready", [received[n] for n in required]

async def main():
    ok, delay = await join(False), await join(True)
    assert ok == ("ready", ["consistent", "12"])
    assert delay == ("hold", ["sum"])
    print(ok, delay)

asyncio.run(main())
```

```text
('ready', ['consistent', '12']) ('hold', ['sum'])
```

## Reading the result

The two identical messages leave the dictionary at size one. A second result for a different name releases the normal join. The stalled case returns the missing identity and the task group waits for cancellation cleanup. Each invocation owns a fresh queue, which isolates runs here. A shared broker requires an explicit run key.

The receiver stores one result per reviewer and processes each delivery once. A bounded queue applies backpressure to producers. TaskGroup propagates unexpected worker exceptions, so a production coordinator should translate expected domain failures into explicit outcomes and handle infrastructure failures separately.

## Interview questions

### Why cancel a worker after a successful join?

A producer might still be emitting redundant progress. Once the contract is fulfilled, closing owned work releases resources.

### What if a duplicate contains different data?

Treat it as a conflict while the join is open. A durable inbox can retain later contradictions for audit even after the result has been published.

### When can the writer produce a partial answer?

Only if the product contract identifies optional evidence and the writer makes missing coverage visible. Required checks still block publication.

## Revision

Join by identity and outcome, apply a single deadline and clean up any unfinished producers.
