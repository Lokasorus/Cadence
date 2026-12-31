{"id": "hld-cache-aside", "p": "system", "g": "Caching", "title": "Cache-aside", "level": "Intermediate", "tags": ["Catch a stale cache fill that finishes after an update", "Caching"], "prerequisites": "Database transactions and ordered events", "related": ["hld-local-cache", "hld-redis"], "sources": {"Microsoft Azure · Cache-aside": "https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside", "Redis · Cache-aside": "https://redis.io/docs/latest/develop/use-cases/cache-aside/", "AWS Builders’ Library · Caching challenges and strategies": "https://aws.amazon.com/builders-library/caching-challenges-and-strategies/"}, "date": "2027-01-01"}

## Catch a stale cache fill that finishes after an update

A product team introduces a cache for book descriptions. On a miss, the API reads the database and inserts the result into the cache. On an edit, the API commits to the database and removes the cached description. Sequential tests pass. Under concurrent requests an old description sometimes reappears immediately after the removal.

In cache-aside, the application explicitly coordinates the cache and source. The database owns `book(id,revision,description)`. `GET /books/{id}` checks the cache, loads on a miss and normally returns that value even if populating the cache fails. An authorized editor uses PUT with an expected revision. The order of operations matters because a cache and a database typically do not share one atomic commit.

```dot
"Reader misses" -> "Load revision 4"
"Load revision 4" -> "Reader pauses"
"Editor commits 5" -> "Delete cache key"
{"Reader pauses" "Delete cache key"} -> "Late fill installs 4"
```

## Account for the gap between reading and filling

Deleting before committing creates an obvious gap. Another request can miss, read the old committed row and cache it before the write finishes. Commit first and then invalidate to close that particular race. An earlier reader may still have loaded four before the commit and be holding it in memory. Deleting an absent key cannot cancel that reader.

One repair is a generation counter attached to the cache key. The reader captures a generation on a miss. An invalidation atomically advances the generation and removes the old value. A fill atomically checks that the generation still matches before publishing. If the check fails the reader restarts. The counter must survive at least as long as outstanding fills. Losing it and reusing the same initial value permits an old fill to succeed.

```dot
"Miss at generation 1" -> "Read revision 4"
"Commit revision 5" -> "Advance generation to 2"
"Read revision 4" -> "Conditional fill"
"Advance generation to 2" -> "Conditional fill"
"Conditional fill" -> "Reject old ticket"
"Reject old ticket" -> "Reload revision 5"
```

## Worked example

Pause a reader after its source lookup. Commit revision five and invalidate. Resume the old reader. First run the naive algorithm, then run the conditional algorithm against the same interleaving. The test also repeats a normal request to demonstrate that the corrected result is reusable.

At a peak of 3,000 reads/s and a 96% hit ratio the source sees about 120 reads/s. If each description is 2 KB, the cache serves 5.76 MB/s of hit payload. Retaining 100,000 descriptions requires roughly 200 MB plus generation metadata. An empty cache can send 25 times the normal read load to the source.

## Implementation

Save as `hld-cache-aside.py` and run `python hld-cache-aside.py` with Python 3.11 or newer.

```python
from threading import Lock

class Cache:
    def __init__(self):
        self.lock = Lock()
        self.generation = 1
        self.entry = None

    def probe(self):
        with self.lock:
            return self.generation, self.entry

    def invalidate(self):
        with self.lock:
            self.generation += 1
            self.entry = None

    def publish(self, ticket, value):
        with self.lock:
            if ticket != self.generation:
                return False
            self.entry = value
            return True

source = (4, "first edition")
cache = Cache()
ticket, prior = cache.probe()
assert prior is None
slow_read = source
source = (5, "second edition")
cache.invalidate()

naive = {}
naive.pop(7, None)
naive[7] = slow_read
print("naive", naive[7])
print("accepted old fill", cache.publish(ticket, slow_read))

def read():
    for _ in range(3):
        token, item = cache.probe()
        if item is not None:
            return item
        current = source
        if cache.publish(token, current):
            return current
    return source

print("guarded", read())
assert read() == cache.probe()[1] == source
```

```text
naive (4, 'first edition')
accepted old fill False
guarded (5, 'second edition')
```

## Reading the result

The naive cache stores four after the invalidation. The rejected ticket forces a fresh lookup and the next probe finds five. Source work occurs outside the lock. Only the check and cache mutation must be indivisible. The example is one process and one key. For a shared cache the compare and write must execute under a shared atomic primitive. A process lock cannot coordinate separate machines.

The hit path takes O(1) metadata work for a bounded key. The miss path adds a database lookup and serialization. This guard cannot protect the period after the database commit but before the invalidation arrives. Persist an invalidation obligation alongside the edit and retry delivery. Add expiry as a fallback and enforce a caller's required revision where stale reads are unacceptable. Monitor rejected fills, lag and fallback volume.

## Interview questions

### Why avoid holding a global cache lock during database access?

A slow lookup for one book would block unrelated requests. Reserve synchronization for short metadata transitions and use per-key coalescing if duplicate misses are costly.

### Does an expiry alone fix the race?

It limits how long the reinserted value remains usable under a fixed deadline policy. It does not stop the stale installation. The TTL may start after the edit that should have invalidated the value.

### When would you prefer immutable keys?

If the caller already knows the desired revision, a revision-specific key makes late fills harmless to newer versions. A reliable pointer to the current revision and cleanup for obsolete keys become the new design concerns.

## Revision

Draw the exact order of source reads, commits, invalidations and fills. A removal affects the current entry. Guard work already in flight separately.
