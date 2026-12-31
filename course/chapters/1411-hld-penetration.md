{"id": "hld-penetration", "p": "system", "g": "Caching", "title": "Penetration", "level": "Intermediate", "tags": ["Cache confirmed absence without hiding a newly published record", "Caching"], "prerequisites": "TTL, positive cache hits and authoritative lookups", "related": ["hld-cache-aside", "hld-eviction"], "sources": {"AWS Builders’ Library · Caching challenges and strategies": "https://aws.amazon.com/builders-library/caching-challenges-and-strategies/", "Redis · Bloom filters": "https://redis.io/docs/latest/develop/data-types/probabilistic/bloom-filter/", "Microsoft Azure · Cache-aside": "https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside"}, "date": "2027-01-01"}

## Cache confirmed absence without hiding a newly published record

A textbook index contains links to exercises that were removed in a previous edition. Every visit asks for the same missing records. A conventional positive cache stores only successful lookups. The database therefore repeats the same unsuccessful work indefinitely. Cache penetration describes requests that continue through the cache to a backing store because the requested values never become ordinary hits.

Separate three cases. A well-formed identifier can be absent according to the authoritative catalog. A record can exist but be unavailable to this caller. A source can time out before answering. Only the first represents a confirmed absence for the relevant catalog scope. Caching a timeout as missing turns an infrastructure fault into an incorrect business result.

```dot
"Repeated lookup for 81" -> "Positive cache misses"
"Positive cache misses" -> "Database returns absent"
"Database returns absent" -> "Nothing retained"
"Nothing retained" -> "Next request repeats work"
```

## Give negative results their own policy

`GET /editions/{edition}/exercises/{id}` validates bounded integer identifiers. The backing table `exercise(edition,id,revision,body)` contains only published exercises in this example. Keep a short-lived marker for a missing pair. Use a dedicated sentinel so a valid empty body cannot be confused with absence. Place a separate size limit on negative entries. Otherwise a stream of never-repeated identifiers can evict useful positive values.

An editor's publish transaction creates the exercise and records a cache invalidation for the same edition and ID. On receipt, remove the negative marker. A lost invalidation leaves a visibility delay bounded by the marker's lifetime under the stated assumptions. If absence cannot be stale, bypass that marker for a caller carrying a fresh publication receipt.

```dot
"Request" -> "Validate edition and ID"
"Validate edition and ID" -> "Negative entry?"
"Negative entry?" -> "Known absent" [label="fresh"]
"Negative entry?" -> "Query authority" [label="miss"]
"Query authority" -> {"Store value" "Short absence" "Transient error"}
```

## Worked example

At times zero and two an old link requests exercise 81. Only the first lookup reaches the source. At three an editor publishes the exercise with an empty body and invalidates the marker. The next read must report found. A separate request for 82 times out and then succeeds immediately on retry.

At 1,000 requests/s with 20% repeatedly asking for ten absent IDs, the source initially sees 200 avoidable reads/s. Under uniform continuous demand, five-second markers reduce steady lookups for those ten IDs to about two per second. At 300 bytes per source reply this changes roughly 60 KB/s to 600 bytes/s. A 50,000-entry negative budget at 80 bytes per entry requires about 4 MB before runtime overhead.

## Implementation

Save as `hld-penetration.py` and run `python hld-penetration.py` with Python 3.11 or newer.

```python
from collections import OrderedDict

ABSENT = object()
source, positive = {}, {}
negative = OrderedDict()
loads = []

def read(key, now, offline=False):
    if key in positive:
        return positive[key]
    if now < negative.get(key, -1):
        return ABSENT
    negative.pop(key, None)
    loads.append(key)
    if offline:
        raise TimeoutError("source unavailable")
    value = source.get(key, ABSENT)
    if value is ABSENT:
        negative[key] = now + 5
        if len(negative) > 2:
            negative.popitem(last=False)
    else:
        positive[key] = value
    return value

def publish(key, body):
    source[key] = body
    negative.pop(key, None)
    positive.pop(key, None)

key = (2,81)
for now in (0,2):
    assert read(key, now) is ABSENT
print("origin reads", len(loads))
publish(key, "")
print("empty but found", read(key, 3) == "")
try:
    read((2,82), 4, offline=True)
except TimeoutError as error:
    print(error)
source[2,82] = "ready"
print(read((2,82), 4))
for n in (83,84,85):
    read((2,n), 5)
assert len(negative) == 2 and (2,83) not in negative
```

```text
origin reads 1
empty but found True
source unavailable
ready
```

## Reading the result

The empty string is a hit because absence uses object identity. The failure branch exits before any negative entry is created. The last three requests demonstrate bounded negative storage. Expected map operations cost O(1). The example leaves positive eviction to a separate layer and assumes serialized publication. Guard concurrent late fills with a generation or source position.

A probabilistic membership filter can avoid some lookups for a large known catalog. A positive answer may be a false positive. More importantly a filter built before a recent insertion may lack that item. Synchronize filter updates with publication or consult a recent-insert overlay. Monitor negative hit rate, distinct missing keys and source failures independently.

## Interview questions

### Why use a shorter TTL for absence?

A new publication can change the answer at any moment. Shorter retention reduces visibility delay. Base it on the actual publication freshness requirement and invalidation reliability.

### How does this differ from a stampede?

Here the same missing data keeps reaching the source because ordinary hits never appear. A stampede is overlapping work during an expensive fill. A system can benefit from both negative markers and coalescing.

### What if missing keys rarely repeat?

A negative cache offers little reuse. Limit its footprint, reject malformed requests before lookup, bound source concurrency and consider a current membership index for known valid identities.

## Revision

Treat known absence as data with a narrow scope and lifetime. Keep source errors and access decisions outside that shared marker.
