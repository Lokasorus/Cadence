{"id": "hld-stampede", "p": "system", "g": "Caching", "title": "Stampede", "level": "Advanced", "tags": ["Share one expensive load without letting a cancelled reader kill it", "Caching"], "prerequisites": "Async tasks, cancellation and cache misses", "related": ["hld-cache-aside", "hld-faults", "hld-eviction"], "sources": {"Cloudflare · Probabilistic cache revalidation": "https://blog.cloudflare.com/sometimes-i-cache/", "AWS Builders’ Library · Caching challenges and strategies": "https://aws.amazon.com/builders-library/caching-challenges-and-strategies/", "Python · Coroutines and tasks": "https://docs.python.org/3/library/asyncio-task.html"}, "date": "2027-01-01"}

## Share one expensive load without letting a cancelled reader kill it

A scholarship list is requested thousands of times each second. Its cached entry expires. The next request begins a 200 ms database query. Before it finishes, hundreds of other requests see the same miss and start identical work. The database slows, misses remain unresolved for longer and even more work accumulates. This feedback loop is a cache stampede.

An ordinary lock around dictionary access keeps the dictionary coherent. It does not prevent many callers from observing absence before anyone publishes a result. Holding one lock throughout every query prevents duplicate work but also blocks unrelated keys. Instead record one in-flight operation per key. The first caller creates a loader task. Followers await the same task. A distinct key can progress independently.

```dot
"Popular key expires" -> {"Request A" "Request B" "Request C"}
{"Request A" "Request B" "Request C"} -> "Three source queries"
```

## Assign cancellation and failure ownership

`GET /awards/{year}` checks access and selects a public `award_list(year,revision,entries)`. Publication commits a new revision and advances the listing pointer. Group requests only for the same revision and visibility scope. An in-flight loader needs its own deadline. A caller timing out should normally detach without cancelling the shared load for everyone else.

Publish successful results and remove the in-flight registration on every exit. A failed task may fail all current followers, but the next request must be able to try again under a bounded retry policy. A registry shared by one event loop coalesces requests only in that process. Across eight workers the same cold key can still trigger eight loads.

```dot
"Leader" -> "In-flight task"
"Follower" -> "In-flight task"
"Cancelled reader" -> "Detach"
"In-flight task" -> "One source lookup"
"One source lookup" -> "Publish and wake waiters"
```

## Worked example

At 2,000 requests/s and a 0.2-second fill time about 400 requests can arrive during one miss. For a 100 KB result, independent loads would fetch around 40 MB from the source for that burst. A single shared task fetches 100 KB in this process. It still owes each caller a response. Holding 400 distinct such entries costs about 40 MB before runtime overhead.

The test deliberately pauses the loader with an event. Three callers join it and the first caller cancels. The remaining two must still complete. A second key fails once and is retried after the registry entry has been cleaned up.

## Implementation

Save as `hld-stampede.py` and run `python hld-stampede.py` with Python 3.11 or newer.

```python
import asyncio
from collections import Counter

async def main():
    cache, active = {}, {}
    calls = Counter()
    release = asyncio.Event()
    joined = asyncio.Event()
    waiting = 0

    async def load(key):
        calls[key] += 1
        try:
            await asyncio.wait_for(release.wait(), timeout=2)
            if key == "B" and calls[key] == 1:
                raise ValueError("source failed")
            cache[key] = key.lower()
            return cache[key]
        finally:
            active.pop(key, None)

    async def read(key):
        nonlocal waiting
        if key in cache:
            return cache[key]
        if key not in active:
            active[key] = asyncio.create_task(load(key))
        waiting += 1
        if waiting == 3:
            joined.set()
        return await asyncio.shield(active[key])

    readers = [asyncio.create_task(read("A")) for _ in range(3)]
    await joined.wait()
    readers[0].cancel()
    try:
        await readers[0]
    except asyncio.CancelledError:
        print("first reader detached")
    release.set()
    print(await asyncio.gather(*readers[1:]))
    try:
        await read("B")
    except ValueError as exc:
        print(exc)
    assert await read("B") == "b"
    print(sorted(calls.items()))
    assert not active and calls["A"] == 1

asyncio.run(asyncio.wait_for(main(), 5))
```

```text
first reader detached
['a', 'a']
source failed
[('A', 1), ('B', 2)]
```

## Reading the result

The active lookup and task registration contain no suspension point, so tasks on this single event loop cannot interleave between them under the default task factory. Shield prevents a cancelled waiter from cancelling the shared task. Cleanup in finally allows the next B request to create a fresh task. A production registry also needs to observe exceptions when all followers have detached.

Expected bookkeeping per request is O(1). Memory grows with distinct active keys, pending callers and resident entries. Cap all three. Measure loads per miss group, wait duration, failures and blocked callers. For public results with a documented stale allowance, serve a previous snapshot during a bounded refresh. Avoid sharing private data or serving expired eligibility decisions as if current.

## Interview questions

### Why does TTL jitter alone fail for one hot key?

Jitter spreads different keys across time. All callers for the same expired key can still miss together. Coalescing or early refresh targets that specific overlap.

### What if every worker starts its own loader?

A shared lease can reduce cross-worker duplication, but expiry can let another worker begin while the first is still running. Publish with version checks and make source reads safe to repeat.

### How should an overloaded loader fail?

Give it a deadline independent of individual clients. Bound queued waiters, propagate one failure to the group and limit immediate retries. Track cold-start behavior so restart traffic cannot bypass admission control.

## Revision

Share an in-flight result per compatible key, isolate caller cancellation and always clear completed or failed loads.
