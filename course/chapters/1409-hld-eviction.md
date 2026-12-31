{"id": "hld-eviction", "p": "system", "g": "Caching", "title": "Eviction", "level": "Intermediate", "tags": ["Choose a victim under a byte budget and a changing workload", "Caching"], "prerequisites": "LRU, LFU and working-set size", "related": ["lru", "mc-lfu", "hld-redis"], "sources": {"Redis · Key eviction": "https://redis.io/docs/latest/develop/reference/eviction/", "Memcached · Performance": "https://docs.memcached.org/serverguide/performance/", "AWS Builders’ Library · Caching challenges and strategies": "https://aws.amazon.com/builders-library/caching-challenges-and-strategies/"}, "date": "2027-01-01"}

## Choose a victim under a byte budget and a changing workload

A document cache holds thousands of small course cards. One full textbook preview arrives and removes most of them. A policy that treats every object as one slot cannot explain the memory spike. An operational cache has a byte budget, a cost for obtaining each item and a workload that changes over time. Deciding what may enter can be as important as choosing what leaves.

Expiration removes eligibility because data is too old. Invalidation removes eligibility because of an observed change. Eviction reclaims capacity even when the value remains correct. Admission decides whether an incoming value deserves space at all. These rules can coexist. A perfectly fresh object larger than the entire budget should bypass the cache without removing useful residents.

```dot
"Three small cards" -> "Six units occupied"
"One large scan" -> "Remove all cards"
"Remove all cards" -> "Cold interactive page"
```

## Optimize a measurable objective

`GET /documents/{id}/preview` reads the latest permitted revision of `document(id,revision,object_key,size)`. Editing the document commits a new immutable version. Use a revisioned cache key and enforce visibility before returning bytes. The example isolates capacity management on already authorized objects. Least recently used evicts the oldest access first. Least frequently used protects popular items but needs aging if popularity changes. Real cache products may approximate these policies to reduce maintenance overhead.

For a read-heavy catalog, compare request hits and origin bytes separately. A policy preferring small items can raise the request hit fraction yet sacrifice a large download that would have saved more bandwidth. Include transformation CPU, latency targets and tenant fairness in an actual selection.

```dot
"Incoming preview" -> "Check size and policy"
"Check size and policy" -> "Bypass large scans"
"Check size and policy" -> "Admit candidate"
"Admit candidate" -> "Evict until it fits"
"Evict until it fits" -> "Record recent access"
```

## Worked example

Take a six-unit cache. A, B and C cost two units each. X costs six. Visit A, B, C, A, X, A, B, C. Ordinary byte-bounded LRU admits X and evicts all three. A second policy refuses items over half the cache. Run both again with X repeated four times to expose the opposite trade-off.

For a 2 GB deployment with 20% reserved for overhead, only about 1.6 GB remains for payload under that estimate. At 8,000 requests/s, a 5 percentage point drop in hit rate means 400 extra source requests/s. If those misses average 50 KB, that is 20 MB/s of additional origin response traffic.

## Implementation

Save as `hld-eviction.py` and run `python hld-eviction.py` with Python 3.11 or newer.

```python
from collections import OrderedDict

sizes = {"A":2, "B":2, "C":2, "X":6, "Z":7}

def replay(trace, limit, max_item):
    cache = OrderedDict()
    used = hits = fetched = evictions = 0
    for name in trace:
        size = sizes[name]
        if name in cache:
            hits += 1
            cache.move_to_end(name)
            continue
        fetched += size
        if size > min(limit, max_item):
            continue
        while used + size > limit:
            _, removed = cache.popitem(last=False)
            used -= removed
            evictions += 1
        cache[name] = size
        used += size
        assert used <= limit
    return hits, fetched, evictions

for trace in ("ABCAXABC", "ABCAXXXXABC"):
    print(trace, replay(trace, 6, 6), replay(trace, 6, 3))
assert replay("ABCZABC", 6, 6) == (3, 13, 0)
assert replay("ABCA", 0, 0) == (0, 8, 0)
```

```text
ABCAXABC (1, 18, 4) (4, 12, 0)
ABCAXXXXABC (4, 18, 4) (4, 30, 0)
```

## Reading the result

Each tuple reports request hits, units fetched and evictions. On the scan the smaller-item rule keeps the interactive set. With repeated X requests it must fetch six units again and again. The second trace shows why a single hit-rate target can choose the more expensive policy. The oversized Z test verifies that bypass leaves the previous residents intact.

One insertion may remove many victims. Over n requests each admitted item is evicted at most once per admission, so the replay costs expected O(n) for bounded keys and hash-backed ordering. Track live bytes and allocator fragmentation as well as entry counts. If eviction becomes continuous, reduce admission of scan traffic, reserve space by workload or increase capacity after checking actual reuse distances.

## Interview questions

### Why not use a TTL instead of an eviction policy?

A large burst can exhaust memory well before the first expiration. TTL limits age. Capacity requires a separate response when all resident entries are still fresh.

### How can LFU perform poorly after an exam ends?

Yesterday's heavily read course may dominate cumulative frequency long after attention moves. Age the counts or compare recent frequency windows and replay traces with a changing hot set.

### What should happen to an unflushed write-behind entry?

Evicting the only acknowledged copy loses data. Keep a durable pending record, flush safely or reject further writes under pressure. Rebuildable read data and pending writes need distinct retention policies.

## Revision

Budget bytes, separate admission from eviction and evaluate request hits alongside avoided origin work on more than one workload.
