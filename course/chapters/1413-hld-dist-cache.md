{"id": "hld-dist-cache", "p": "system", "g": "Caching", "title": "Distributed caching", "level": "Advanced", "tags": ["Keep a two-level cache from extending a stale record's lifetime", "Caching"], "prerequisites": "Shard routing, local caching, revisions and failure domains", "related": ["hld-ring", "hld-local-cache", "hld-invalidation", "hld-avalanche"], "sources": {"Azure · Caching guidance": "https://learn.microsoft.com/en-us/azure/architecture/best-practices/caching", "AWS Builders’ Library · Caching challenges and strategies": "https://aws.amazon.com/builders-library/caching-challenges-and-strategies/", "Redis · Client-side caching": "https://redis.io/docs/latest/develop/reference/client-side-caching/"}, "date": "2027-01-01"}

## Keep a two-level cache from extending a stale record's lifetime

A service places a small cache in every application process and a larger shared cache behind them. A shared entry has a sixty-second lifetime. At second 59 a process copies it into a local entry and gives the local copy a new sixty-second lifetime. The client may now observe nearly two minutes of age despite both caches advertising one minute. The mistake is treating a transfer between layers as a fresh observation of the source.

A distributed cache spreads cached records across networked nodes. Many application replicas can reuse one fill. A local first level, called L1 here, avoids a network round trip for repeated hot reads. The shared second level, L2, buffers the aggregate demand. Both hold disposable copies. The database remains responsible for accepting changes and recovering after loss.

```dot
"Source at second 0" -> "L2 expires at 60"
"L2 expires at 60" -> "L1 copies at 59"
"L1 copies at 59" -> "Wrong new expiry at 119"
```

## Transfer the freshness budget

Store `catalog(tenant,id,revision,title)`. A public `GET /catalog/{id}` checks the caller's tenant, required revision and local entry deadline. A miss consults the designated shared shard. A shared miss or failure reaches a bounded origin loader. Cache the result using the original source observation deadline. A promotion to L1 must use the earlier of the remaining shared lifetime and the local policy limit.

An editor's PUT commits a new revision and emits invalidation events for L1 and L2. An editor needing immediate visibility supplies the committed minimum revision. An invalidation arriving late must not remove a newer version. The fixture uses one logical clock for clarity. On different hosts, monotonic clock readings are not interchangeable. Transfer a remaining lifetime conservatively, subtract transport delay or use a trusted source deadline with a clock-skew allowance.

```dot
"Request" -> "Process L1"
"Process L1" -> "Shared L2" [label="miss"]
"Shared L2" -> "Origin budget" [label="miss or down"]
"Shared L2" -> "Keep original deadline" [label="hit"]
"Origin budget" -> "Read current row"
"Read current row" -> "New source deadline"
```

## Worked example

At second zero A loads revision one. B arrives at second 59. Its ten-second local policy allows only one second of remaining shared freshness. At second 60 B must reload. A later edit creates revision three and the editor bypasses an older local value. A simulated shared outage checks that the source path still respects its budget.

Suppose 20,000 requests/s hit L1 80% of the time. L2 sees 4,000 requests/s and hits on 90% of those, so the origin sees 400/s. At 2 KB per value the hit responses from L2 carry about 7.2 MB/s. One million shared entries need roughly 2 GB before metadata. Losing L2 can multiply origin demand tenfold even with a healthy L1.

## Implementation

Save as `hld-dist-cache.py` and run `python hld-dist-cache.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Entry:
    rev: int
    end: int

l1 = {}
l2 = {}
origin = {"course":1}
loads = []

def valid(item, now, minimum):
    return item is not None and item.end > now and item.rev >= minimum

def read(worker, key, now, minimum=0, connected=True, permit=True):
    local = l1.get((worker, key))
    if valid(local, now, minimum):
        return local.rev, "L1"
    entry = l2.get(key) if connected else None
    path = "L2"
    if not valid(entry, now, minimum):
        if not permit or origin[key] < minimum:
            raise RuntimeError("source unavailable")
        loads.append(now)
        entry = Entry(origin[key], now + 60)
        path = "source"
        if connected:
            l2[key] = entry
    l1[worker,key] = Entry(entry.rev, min(entry.end, now + 10))
    return entry.rev, path

print(read("A","course",0))
print(read("B","course",59))
assert l1["B","course"].end == 60
origin["course"] = 2
print(read("B","course",60))
origin["course"] = 3
print(read("B","course",61,minimum=3))
try:
    read("C","course",62,connected=False,permit=False)
except RuntimeError as error:
    print(error)
assert loads == [0,60,61]
```

```text
(1, 'source')
(1, 'L2')
(2, 'source')
(3, 'source')
source unavailable
```

## Reading the result

B's first promotion cannot extend the shared deadline. The editor's required revision overrides both layers. C receives an explicit failure when the shared tier is unavailable and the origin has no permit. For readability this example holds a single public value and represents admission as a Boolean. A deployment needs real concurrency limits, per-tenant keys and bounded caches.

Expected local lookup is O(1). A routed L2 request adds network and serialization costs. Use short deadlines and distinguish genuine misses from timeouts. Observe per-layer hit ratios with the correct denominators, source amplification, hot shards and age at delivery. A cache node replacement has to warm existing keys. Preserve enough capacity to survive that interval.

## Interview questions

### Can you add the two layer hit percentages?

The second ratio is conditional on missing the first layer. The combined hit fraction is 0.8 plus 0.2 times 0.9, or 98% in this example.

### Why avoid a fresh TTL after a promotion?

A cache hit supplies no evidence that the source is unchanged. Only a validated source read or an equivalent freshness guarantee can justify resetting the original observation deadline.

### How do you handle a stale client routing map after a shard move?

Bound old entries by version and age. Refresh routing metadata on topology changes, direct changes to current owners and guard old fills. During the transition throttle origin fallback so a routing change does not become a cache avalanche.

## Revision

Compute load and freshness across all layers. A local copy inherits its remaining lifetime and a failed shared tier must not create unlimited source traffic.
