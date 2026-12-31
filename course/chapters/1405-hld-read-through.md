{"id": "hld-read-through", "p": "system", "g": "Caching", "title": "Read-through", "level": "Intermediate", "tags": ["Give every caller the same rules for loading missing values", "Caching"], "prerequisites": "Cache misses, repository interfaces and batch queries", "related": ["hld-cache-aside", "hld-graphql"], "sources": {"Ehcache · Cache loaders and writers": "https://www.ehcache.org/documentation/3.10/writers.html", "Oracle Coherence · Caching data sources": "https://docs.oracle.com/en/middleware/standalone/coherence/14.1.1.0/develop-applications/caching-data-sources.html", "AWS Builders’ Library · Caching challenges and strategies": "https://aws.amazon.com/builders-library/caching-challenges-and-strategies/"}, "date": "2027-01-01"}

## Give every caller the same rules for loading missing values

The timetable page, search results and student dashboard all need short course descriptions. Each team has implemented its own miss handling. One endpoint treats a timeout as an empty title and caches it for a day. Another reads the database once per missing course. A third forgets to check the language in the key. The common problem is duplicated responsibility for loading the same representation.

In a read-through design the application asks a cache abstraction for a value. The cache invokes a configured loader when the entry is missing. A loader can live in a library inside the application or in a cache product supporting that integration. An ordinary remote key-value store does not automatically know how to query a relational database. Choose the component that owns the loader and make its error contract visible.

```dot
"Timetable" -> "Loader A"
"Dashboard" -> "Loader B"
"Search" -> "Loader C"
{"Loader A" "Loader B" "Loader C"} -> "Course table"
```

## Return a value, a known absence or an error

The authoritative table is `course(id,language,title,revision)`. `GET /catalog/summaries` accepts a bounded list of IDs. The caller checks access and passes only eligible public keys to the cache. A batch loader deduplicates misses, issues one indexed query, then reconstructs the requested order including repeats. A missing course produces an absent result for that key. A failed source query produces an exception for the batch. Collapsing the two outcomes would convert a database outage into apparently deleted courses.

On an authorized title edit, commit the source row and invalidate the affected language entry. The sequential fixture assumes invalidation is delivered between requests. With concurrent loads use the revision or generation guard from cache-aside. A reusable loader centralizes that policy but cannot eliminate the race simply by moving code.

```dot
"Three API handlers" -> "Read-through cache"
"Read-through cache" -> "Known entries"
"Read-through cache" -> "Distinct misses"
"Distinct misses" -> "Batch loader" -> "Source"
"Known entries" -> "Restore order"
"Source" -> "Restore order"
```

## Worked example

The first request contains [7,8,7]. A single loader call fetches 7 and 8. A second request for [8,9] needs only 9. Force a failure on that read and verify the cache can retry when the source recovers. Finally request a course that does not exist.

At peak 250 pages/s with 20 distinct keys each, a 90% item hit rate leaves about 500 missing keys/s. A single bounded batch per page makes at most 250 source calls/s under this model. With 600-byte responses per key, clients receive about 3 MB/s. A 40,000-entry cache retains about 24 MB of payload.

## Implementation

Save as `hld-read-through.py` and run `python hld-read-through.py` with Python 3.11 or newer.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE course(id INTEGER, lang TEXT, title TEXT, PRIMARY KEY(id,lang));
INSERT INTO course VALUES(7,'en','OS'),(8,'en','DB'),(9,'en','AI');
""")
calls = []
offline = False

def load(lang, ids):
    calls.append(ids)
    if offline:
        raise TimeoutError("catalog unavailable")
    slots = ",".join("?" for _ in ids)
    sql = f"SELECT id,title FROM course WHERE lang=? AND id IN ({slots})"
    return dict(db.execute(sql, (lang, *ids)))

class Summaries:
    def __init__(self, loader):
        self.loader, self.entries = loader, {}

    def read(self, lang, ids):
        if len(ids) > 20:
            raise ValueError("page too large")
        missing = sorted({k for k in ids if (lang, k) not in self.entries})
        if missing:
            found = self.loader(lang, missing)
            for k, value in found.items():
                self.entries[lang, k] = value
        return [self.entries.get((lang, k)) for k in ids]

cache = Summaries(load)
print(cache.read("en", [7,8,7]))
offline = True
try:
    cache.read("en", [8,9])
except TimeoutError as error:
    print(error)
offline = False
print(cache.read("en", [8,9]))
print(cache.read("en", [99]))
print(calls)
assert calls == [[7,8],[9],[9],[99]]
```

```text
['OS', 'DB', 'OS']
catalog unavailable
['DB', 'AI']
[None]
[[7, 8], [9], [9], [99]]
```

## Reading the result

The failed attempt adds no entry for 9. On recovery the same miss is retried and returns AI. The final None describes an absent record and is deliberately not retained. Whether to cache absence needs a separate lifetime and invalidation rule. Only SQL parameter placeholders are generated. Keys and language are bound values.

For n requests with u unique misses, local work costs expected O(n + u log u) due to sorting. Sorting is useful here for deterministic traces. Reconstructing order by iterating the SQL result would lose duplicates. Limit batch size, bound memory and record loader failures, keys per batch and load wait time. A failure of one optional field can be handled separately if the API contract allows a partial response.

## Interview questions

### What changes from cache-aside?

With cache-aside the application coordinates miss detection and source access. Here callers use a read interface whose implementation owns loading. Both still need an authoritative source and explicit freshness rules.

### Does batching prevent a stampede?

It removes duplicates within one batch. Hundreds of simultaneous batches can still ask for the same absent key. Share in-flight work per key or use a bounded refresh strategy.

### How do you reuse this loader for private data?

Derive scope from trusted identity, check access before returning a hit and include every representation-changing dimension in the key. If permissions can change rapidly, keep the permission decision authoritative and separate from cached content.

## Revision

Centralize the miss contract. Preserve multiplicity and order, and never cache a source failure as an ordinary missing result.
