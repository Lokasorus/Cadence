{"id": "hld-write-through", "p": "system", "g": "Caching", "title": "Write-through", "level": "Intermediate", "tags": ["Define success when a synchronous cache update fails", "Caching"], "prerequisites": "Transactions, revisions and idempotent commands", "related": ["hld-read-through", "hld-cache-aside", "idempotency"], "sources": {"Ehcache · Cache loaders and writers": "https://www.ehcache.org/documentation/3.10/writers.html", "AWS · Caching strategies": "https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/Strategies.html", "Oracle Coherence · Caching data sources": "https://docs.oracle.com/en/middleware/standalone/coherence/14.1.1.0/develop-applications/caching-data-sources.html"}, "date": "2027-01-01"}

## Define success when a synchronous cache update fails

A teacher edits a published lesson and opens the course list immediately. The database contains the new title, yet a hot cached listing still shows the old one. A write-through design puts cache maintenance in the synchronous update path. That can improve freshness for frequently read items. It also adds a failure point to a user-visible operation.

Different products place the write coordinator in different components. Here a repository accepts the command, commits the authoritative row first and synchronously installs the committed value in the cache before reporting a fully refreshed result. An API can distinguish saved from saved-and-refreshed. A client receiving a partial result must not create a new logical edit merely to repair a failed cache write.

```dot
"Edit" -> "Commit database"
"Commit database" -> "Return success"
"Old cached value" -> "Next read shows old title"
```

## Identify the two separate commit points

`PUT /lessons/{id}` requires an authorized editor, a request identifier and an expected revision. Store `lesson(id,revision,title)` and `receipt(editor,request,payload,revision)` together. The cache holds the latest known public version. Only publish a candidate at least as new as the stored revision. That comparison and replacement must be atomic at the cache. In a concurrent system the test belongs in the cache operation or transaction.

If persistence fails, never advertise the proposed value through the cache. If persistence succeeds and publication fails, return the committed revision and mark the projection pending. A durable repair obligation written with the receipt can trigger a retry. `GET /lessons/{id}` from the editing client carries a minimum version so the old cache cannot mask its own successful write. Other readers can still see stale data until repair unless their contract requires a stronger check.

```dot
"Editor" -> "Write coordinator"
"Write coordinator" -> "Commit row and receipt"
"Commit row and receipt" -> "Publish by revision"
"Publish by revision" -> "Refreshed" [label="ok"]
"Publish by revision" -> "Saved / repair" [label="timeout"]
```

## Worked example

Revision one says Intro. Request A commits Data as revision two but its cache call fails. The editor reads two through the minimum-version path. Request B commits Data models as revision three. A late replay of A must recover its own receipt without overwriting three.

Assume 100 edits/s at peak, each publishing a 4 KB projection. That adds 400 KB/s of cache payload. Retaining 200,000 projections costs 800 MB before metadata. A 12 ms source write followed by a 5 ms cache operation costs about 17 ms when sequential, before queuing. Populating every edit wastes work for lessons nobody reads.

## Implementation

Save as `hld-write-through.py` and run `python hld-write-through.py` with Python 3.11 or newer.

```python
class Repository:
    def __init__(self):
        self.row = self.cached = (1, "Intro")
        self.receipts = {}
        self.pending = set()

    def save(self, key, base, title, cache_up=True):
        if key in self.receipts:
            prior, version = self.receipts[key]
            if prior != (base, title):
                raise ValueError("request conflict")
        else:
            if base != self.row[0]:
                raise ValueError("stale edit")
            version = base + 1
            self.row = (version, title)
            self.receipts[key] = ((base, title), version)
            self.pending.add(key)
        if cache_up:
            if version >= self.cached[0]:
                self.cached = (version, title)
            self.pending.discard(key)
        return version, key in self.pending

    def read(self, minimum=0):
        value = self.cached if self.cached[0] >= minimum else self.row
        if value[0] < minimum:
            raise RuntimeError("unavailable")
        return value

r = Repository()
print(r.save("A", 1, "Data", cache_up=False))
print(r.read(), r.read(minimum=2))
print(r.save("B", 2, "Data models"))
print(r.save("A", 1, "Data"))
print(r.read())
assert not r.pending and r.cached == r.row == (3, "Data models")
```

```text
(2, True)
(1, 'Intro') (2, 'Data')
(3, False)
(2, False)
(3, 'Data models')
```

## Reading the result

The Boolean in each receipt means repair is pending. The old A repair becomes unnecessary once a later revision is present. The fixture assumes one serialized owner and retained cache state. On eviction an older repair could otherwise refill an empty slot. A robust repair worker reads the latest source row and checks a version fence that survives invalidation. The in-memory receipt set must become durable before this protocol can survive crashes.

Expected metadata work is constant per operation with bounded keys. Memory grows with receipts and outstanding repairs. Set a retention period consistent with the retry contract. Measure source commit latency, cache publication latency, pending repair age and version bypasses separately. During a cache outage keep a bounded database path and communicate the weaker read guarantee.

## Interview questions

### Why write the database first in this contract?

The database owns accepted edits. Publishing before a rejected transaction could expose a title that never committed. The opposite order still needs repair after a cache failure.

### Does write-through guarantee that all readers see the latest write?

A separate local cache, an older in-flight fill or an uncoordinated writer can violate that expectation. Review every writer, version rule and read path before promising freshness.

### When would invalidation be preferable to supplying a new value?

If most edited objects are cold or one edit affects many expensive views, deleting or versioning the projections lets demand decide what to rebuild. Protect the subsequent miss path against bursts.

## Revision

Name both commit points. Preserve the source receipt, publish monotonically and give stale-sensitive readers a safe bypass.
