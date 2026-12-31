{"id": "hld-local-cache", "p": "system", "g": "Caching", "title": "Local caching", "level": "Beginner", "tags": ["Explain why two healthy application replicas return different titles", "Caching"], "prerequisites": "Hash maps, processes and time intervals", "related": ["lru", "hld-scale", "hld-db-replication"], "sources": {"AWS Builders’ Library · Caching challenges and strategies": "https://aws.amazon.com/builders-library/caching-challenges-and-strategies/", "Microsoft Azure · Cache-aside": "https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside", "Python · functools": "https://docs.python.org/3/library/functools.html"}, "date": "2027-01-01"}

## Explain why two healthy application replicas return different titles

An editor renames a course at 10:00. A student refreshes the catalog and sees the new title. A second refresh shows the old one. Both application servers are healthy and both use the same database. The missing detail is where a read can finish. A local cache lets a process answer from its own memory without consulting any other machine. A value replaced in one process has no automatic effect on the others.

Start with public course titles. Agree that a visitor can see a title up to thirty seconds out of date. The editing screen must show the committed revision immediately. Do not apply this relaxed policy to enrollment permissions. A lookup always checks permission separately before exposing restricted content. Our baseline reads the authoritative row for every request.

```dot
"Catalog request" -> "Application"
"Application" -> "Course database" [label="every read"]
"Editor" -> "Course database" [label="commit"]
```

## Define the lifetime of a copy

Store `course(id,language,revision,title)`. The cache key contains both ID and language. A local entry stores the immutable value, revision and deadline. On `GET /courses/{id}` a process checks that the entry exists, has not expired and satisfies the reader's minimum revision. Otherwise it loads the database and replaces the entry. Successful reads may affect eviction order, but they never extend this freshness deadline. A popular title could otherwise stay stale forever.

An authorized `PUT` commits a new revision and returns it to the editor. The editor includes that revision in a follow-up read. A server with an older entry must reload from a sufficiently current source. A monotonic elapsed-time clock works for process-local deadlines. A revision travels across processes. A local clock reading should not.

```dot
"Balancer" -> {"Replica A" "Replica B"}
"Replica A" -> "A memory"
"Replica B" -> "B memory"
"A memory" -> "Primary" [label="miss"]
"B memory" -> "Primary" [label="too old"]
```

## Worked example

Both replicas cache version one at second zero. At second five a rename commits. Replica A serves the editor with minimum version two. B still serves version one to an ordinary visitor at second six. Reading B exactly at second thirty forces a fresh load. The fixture uses a controllable clock and two independent caches so it can test the boundary without sleeping.

Suppose eight workers each cap memory at 20,000 entries of roughly 600 bytes. Budget 96 MB of value and key data across workers before object and allocator overhead. At 4,000 peak reads/s with a measured 90% hit ratio, the database receives 400 reads/s. With 500-byte responses that is 200 KB/s of database response payload. A rolling restart can take the hit ratio close to zero.

## Implementation

Save as `hld-local-cache.py` and run `python hld-local-cache.py` with Python 3.11 or newer.

```python
from collections import OrderedDict

primary = {(7, "en"): (1, "Databases"), (7, "hi"): (1, "DB")}
key = (7, "en")

class Local:
    def __init__(self, capacity=2):
        self.entries = OrderedDict()
        self.capacity = capacity
        self.loads = 0

    def get(self, key, now, minimum=0):
        entry = self.entries.get(key)
        if entry:
            deadline, value = entry
            if now < deadline and value[0] >= minimum:
                self.entries.move_to_end(key)
                return value
        value = primary[key]
        self.loads += 1
        if value[0] < minimum:
            raise ValueError("required revision unavailable")
        self.entries[key] = (now + 30, value)
        self.entries.move_to_end(key)
        if len(self.entries) > self.capacity:
            self.entries.popitem(last=False)
        return value

a, b = Local(), Local()
assert a.get(key, 0) == b.get(key, 0)
primary[key] = (2, "Database systems")
print("editor", a.get(key, 5, minimum=2))
print("visitor", b.get(key, 6))
print("deadline", b.get(key, 30))
assert b.get((7, "hi"), 30)[1] == "DB"
assert a.loads == 2 and b.loads == 3
```

```text
editor (2, 'Database systems')
visitor (1, 'Databases')
deadline (2, 'Database systems')
```

## Reading the result

The freshness rule explains the different responses. The Hindi lookup also verifies that the language belongs in the key. Expected lookup and recency updates cost O(1) for bounded keys. The live dictionary uses O(capacity) entries. The example assumes serialized calls, instantaneous loads and a current primary. In a real process, protect metadata during concurrent updates, coalesce duplicate loads and avoid installing an older response after a newer one.

Measure hits, load latency, evictions and memory per process. If the primary fails after expiry, decide explicitly whether a stale public title may be displayed with an age label. An editor requiring version two must get a clear unavailable result if that revision cannot be confirmed. Warm workers in stages and bound simultaneous misses.

## Interview questions

### Why can adding replicas increase database load?

Each cold cache has to learn the popular keys. Splitting a low-frequency request stream can also leave each process with too few repeated reads before expiry.

### Does a thirty-second TTL guarantee data is at most thirty seconds old?

Only under assumptions about the source and fill timing. A lagging replica may return an already old revision. Slow in-flight fills can extend the effective age. Carry a source timestamp or version when the bound matters.

### When is a shared cache worth the network hop?

Compare avoided database work and duplicate memory with remote latency, availability and operating cost. A small local layer over a shared cache can help hot immutable records, provided both layers obey the same freshness contract.

## Revision

Locality saves a network trip. Each process owns its copy, so define identity, expiry, memory limits and the minimum version a caller may accept.
