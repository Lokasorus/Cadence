{"id": "hld-redis", "p": "system", "g": "Caching", "title": "Redis", "level": "Intermediate", "tags": ["Share a versioned catalog entry between workers", "Caching"], "prerequisites": "Key-value storage, JSON and conditional updates", "related": ["hld-local-cache", "hld-keyvalue"], "sources": {"Redis · SET": "https://redis.io/docs/latest/commands/set/", "Redis · Key eviction": "https://redis.io/docs/latest/develop/reference/eviction/", "fakeredis · Documentation": "https://fakeredis.readthedocs.io/en/latest/", "AWS Builders’ Library · Caching challenges and strategies": "https://aws.amazon.com/builders-library/caching-challenges-and-strategies/"}, "date": "2027-01-01"}

## Share a versioned catalog entry between workers

Twelve workers all reload the same popular public course after a deployment. Their individual memory caches are cold together. A shared Redis instance can retain a reusable entry across application restarts. It adds a network dependency and a common capacity limit. Decide whether surviving an application restart offsets the extra round trip and the work needed to keep that shared copy current.

The catalog database owns `course(id,revision,title)`. The cache contains serialized public projections. A key such as `catalog:v1:course:7:r4` includes the representation schema and source revision. A listing already carries that revision. Reading a course by revision is useful when clients navigate from a known catalog snapshot. A request for the latest revision still needs a trustworthy way to discover it.

```dot
"Worker A cold" -> "Catalog writer"
"Worker B cold" -> "Catalog writer"
"Worker C cold" -> "Catalog writer"
```

## Publish one immutable value with an expiry

An editor's PUT creates revision five and updates the authoritative catalog pointer in a transaction. Subsequent listing responses refer to five. A delayed loader for revision four can still finish, but its different key cannot overwrite five. Retain historical snapshots long enough to serve valid old references, or explicitly ask the reader to refresh. Never put a newer representation under an older revision key.

A GET decodes the cached JSON if present. On a miss, read the exact snapshot and use Redis SET with NX and EX together. NX installs only when absent. EX attaches a lifetime in seconds as part of that write. A crash between separate SET and EXPIRE commands could leave a supposedly temporary value without its expiry. NX controls competing installations. It does not stop workers from doing duplicate database reads before reaching SET.

```dot
"Workers" -> "Redis lookup"
"Redis lookup" -> "Revision 5 hit"
"Redis lookup" -> "Load exact snapshot" [label="miss"]
"Load exact snapshot" -> "SET NX EX"
"Editor commit" -> "Revision 6 key"
```

## Worked example

Two independent clients share one local fake server. A fills revision four and B retrieves it. A new snapshot becomes available. B requests five and an old writer attempts to replace four with a conflicting value. Only the immutable values should survive. Finally simulate eviction by deleting the exercise key and verify a reload.

At 10,000 peak lookups/s, 1 KB per value and 95% hits, Redis serves about 9.5 MB/s of hit payload. The database sees about 500 snapshot lookups/s. Retaining three versions of 100,000 courses at 1 KB uses 300 MB before keys, allocator overhead and replicas. Set an explicit memory policy and measure actual consumption.

The program uses the redis-py interface against fakeredis in memory. It exercises command behavior without opening an external connection. It does not measure Redis performance, persistence, replication or eviction timing.

## Implementation

Install the example dependency in a virtual environment with `python -m pip install fakeredis==2.32.1`.

Save as `hld-redis.py` and run `python hld-redis.py` with Python 3.11 or newer.

```python
# dependency fakeredis==2.32.1
import json
import fakeredis

server = fakeredis.FakeServer()
a, b = [fakeredis.FakeRedis(server=server, decode_responses=True) for _ in range(2)]
source = {(7,4):"Databases"}
loads = []

def key(course, rev):
    return f"catalog:v1:course:{course}:r{rev}"

def read(client, course, rev):
    name = key(course, rev)
    raw = client.get(name)
    if raw is None:
        title = source[course, rev]
        loads.append((course, rev))
        raw = json.dumps({"revision":rev, "title":title})
        client.set(name, raw, nx=True, ex=600)
    value = json.loads(raw)
    if value["revision"] != rev:
        raise ValueError("wrong snapshot")
    return value["title"]

print(read(a, 7, 4), read(b, 7, 4))
assert 0 < b.ttl(key(7,4)) <= 600
source[7,5] = "Database systems"
print(read(b, 7, 5))
assert not a.set(key(7,4), "conflict", nx=True, ex=600)
assert read(b, 7, 4) == "Databases"
b.delete(key(7,4))
print(read(a, 7, 4), loads)
assert len(loads) == 3
```

```text
Databases Databases
Database systems
Databases [(7, 4), (7, 5), (7, 4)]
```

## Reading the result

The shared key eliminates B's first source read. The final list shows the initial fill, the new revision and a refill after removal. Returning the loader's own value after a lost NX race is safe here because each source revision is immutable. It would be unsafe for a mutable balance. Serialization and transmission cost O(value bytes) even when key lookup is expected constant time.

Set connection and command deadlines, authenticate services with restricted permissions and keep Redis on protected network paths. On cache failure fall back through a bounded source pool. Monitor timeouts separately from misses, plus evictions, memory and hot keys. The durable catalog remains recoverable even if the entire cache disappears.

## Interview questions

### What does a missing cache key prove?

Only that no reusable value was returned. Expiration, eviction, an earlier failed population or a never-requested snapshot can all produce a miss. Check the authority before reporting absence.

### Why include a schema version and a content revision?

The schema describes how to decode bytes. The revision identifies which business data those bytes represent. A format rollout may change one without changing the other.

### Could a shared cache make a deployment outage worse?

Yes. A fleet that assumes every hit is fast can overwhelm the database during a Redis outage. Test empty-cache and timeout scenarios, bound fallback concurrency and prioritize essential operations.

## Revision

A versioned Redis key isolates late fills. Publish value and expiry together and treat the shared cache as rebuildable infrastructure.
