{"id": "shortener", "p": "system", "g": "Case studies", "title": "URL shortener", "level": "Advanced", "tags": ["API", "capacity", "cache", "sharding", "redirects"], "prerequisites": "HTTP, indexes and basic throughput calculations", "related": ["lru", "idempotency", "subnets"], "sources": {"HTTP semantics · RFC 9110": "https://www.rfc-editor.org/rfc/rfc9110.html", "PostgreSQL · INSERT": "https://www.postgresql.org/docs/current/sql-insert.html", "Redis · Eviction": "https://redis.io/docs/latest/develop/reference/eviction/"}, "date": "2026-12-31", "requires": ["lru"]}

## Clarify the product

A publisher prints a short link on packaging. A reader scanning it should reach the intended destination even years later. The publisher may disable a link or change its destination. A guessed short code should never grant access to a private document. Treat the redirect as a public pointer and leave access checks to the destination.

Ask whether custom aliases are needed, whether a code may ever be reused, how quickly a takedown must propagate and whether click counts must be exact. For this exercise use generated codes, no reuse, authenticated creation, public reads and approximate analytics. Assume an acceptable stale interval of 30 seconds for ordinary edits. Emergency disables must be checked against a separate deny list before any cached redirect.

## Worked example

Assume 10 million creates and 1 billion redirects daily. There are 86,400 seconds per day. The mean rates are about 116 writes and 11,574 reads per second. At a tenfold peak plan for 1,160 creates and 116,000 reads per second. These are design inputs for a hypothetical service.

|Quantity|Calculation|Estimate|
|---|---|---|
|Five-year records|10 million × 365 × 5|18.25 billion|
|Raw storage|400 bytes × records|7.3 TB|
|Three copies|3 × raw storage|21.9 TB before indexes|
|Peak redirect egress|116,000 × 600 bytes|69.6 MB/s before overhead|
|Hot set|20 million × 500 bytes|10 GB before allocator overhead|

A 95% hit rate leaves about 5,800 reads per second for storage at peak. Losing the entire cache changes that to 116,000. Sizing only for the steady-state miss rate leaves an outage waiting to happen. Measure the distribution of keys and simulate cold starts.

## API and initial architecture

```text
POST /v1/links
Idempotency-Key: publish-17
{"url":"https://example.org/guide"}

201 Created
{"code":"Ab3x7Kp90Q","version":1}

GET /Ab3x7Kp90Q
302 Found
Location: https://example.org/guide
Cache-Control: no-store
```

Use a temporary redirect because the publisher can change the target. A browser that permanently caches a redirect can bypass later edits. For a GET-only route reject unsupported methods. Return 404 for an unknown code. A known retired code may return 410. For updates use an authenticated owner check and an expected version to prevent lost edits.

```dot
"Browser" -> "HTTP service"
"Publisher" -> "HTTP service"
"HTTP service" -> "SQL primary\nunique code index"
```

Start with a single authoritative mapping table. The primary lookup key is the short code. Add a separate owner index for management queries. Keep analytics outside the row so a viral redirect does not continually lock the same mapping.

```text
links(code PK, owner, url, version, disabled, expires_at)
owner_index(owner, created_at, code)
requests(owner, operation_id, canonical_body, code)
  unique(owner, operation_id)
outbox(event_id PK, code, version, change)
```

## Choosing the code

Ten base-62 positions give 62¹⁰ possible strings, about 839 quadrillion. At 18.25 billion occupied codes a uniform independent candidate hits an existing code with probability about 2.17 × 10⁻⁸. Across billions of creations collisions are still expected. Let a unique constraint arbitrate concurrent inserts and retry with a fresh candidate on a code conflict. A separate read followed by a blind insert is racy. Compare codes with case-sensitive collation.

A sequential ID encoded in base 62 avoids random collisions but exposes creation order and needs coordinated allocation. Independent candidate generation makes it easier to distribute producers. It still needs an authoritative uniqueness decision.

## Implementation

Save as `links.py` and run `python links.py`. This executable storage example isolates collision handling, request replay and retirement. Production URL policy, authentication and HTTP serving belong at the service boundary. The caller supplies a validated destination and candidate generator. Tests deliberately inject a collision.

```python
import sqlite3
import secrets
import string

alphabet = string.ascii_letters + string.digits

def random_code():
    return "".join(secrets.choice(alphabet) for _ in range(10))

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE links(code TEXT PRIMARY KEY, owner TEXT NOT NULL,
  url TEXT NOT NULL, disabled INTEGER DEFAULT 0);
CREATE TABLE requests(owner TEXT, op TEXT, original TEXT, code TEXT,
  PRIMARY KEY(owner, op));
""")

def publish(owner, op, url, candidate=random_code):
    with db:
        db.execute("BEGIN IMMEDIATE")
        prior = db.execute(
            "SELECT original,code FROM requests WHERE owner=? AND op=?",
            (owner,op)).fetchone()
        if prior:
            if prior[0] != url:
                raise ValueError("operation already used")
            return prior[1]
        for _ in range(5):
            code = candidate()
            inserted = db.execute("""INSERT INTO links(code,owner,url)
                VALUES(?,?,?) ON CONFLICT(code) DO NOTHING""", (code,owner,url))
            if inserted.rowcount:
                db.execute("INSERT INTO requests VALUES(?,?,?,?)",
                           (owner,op,url,code))
                return code
        raise RuntimeError("no available candidate")

def resolve(code):
    row = db.execute("SELECT url,disabled FROM links WHERE code=?", (code,)).fetchone()
    if not row:
        return 404, None
    return (410,None) if row[1] else (302,row[0])

pool = iter(["Ab3x7Kp90Q","Ab3x7Kp90Q","m4tK82kP7X"])
a = publish("Ada","17","https://example.org/guide",pool.__next__)
b = publish("Ada","18","https://example.org/news",pool.__next__)
assert a != b and resolve("missing") == (404,None)
assert publish("Ada","17","https://example.org/guide") == a
print(a, resolve(a)[0], b)
with db:
    db.execute("UPDATE links SET disabled=1 WHERE owner=? AND code=?",("Ada",a))
print(resolve(a)[0])
```

```text
Ab3x7Kp90Q 302 m4tK82kP7X
410
```

The first insert reserves the first candidate. The second attempt encounters a duplicate and consumes the next candidate. The subsequent replay reads the request record before generating any code. Retiring a code leaves its unique row in place. A mapping lookup with a B-tree index takes O(log n) comparisons. The test limits retries so a faulty generator cannot occupy a worker indefinitely.

## Scaled architecture

```dot
"Reader" -> "Edge deny list" -> "Redirect fleet"
"Redirect fleet" -> "Regional cache" -> "Read replicas"
"Redirect fleet" -> "Event queue" -> "Analytics"
"Owner" -> "Write service" -> "Mapping primary"
"Mapping primary" -> "Read replicas"
"Mapping primary" -> "Outbox relay" -> "Regional cache"
```

**Write path.** Authenticate, validate the destination and canonical request, claim the operation and insert the mapping. Save an invalidation event inside the commit. Return the stored code on retries. For horizontal scaling, partition by code. An owner-keyed operation record may now sit on a different shard. Either retain a transactional store spanning both, or reserve the candidate in the operation record and drive a recoverable pending-to-active workflow. Splitting the two writes without a recovery plan loses replay safety.

**Read path.** Check the emergency deny list, then the regional cache. On a miss, allow one request to fill the entry while others wait briefly. Query the regional replica. If a newly created code is absent, consult the primary before caching a negative result. Apply short negative lifetimes so a recent miss does not conceal a new mapping.

**Updates.** Increment the row version and publish the new version through the outbox. A stale read in flight can repopulate an invalidated entry. Keep a version floor at the cache and reject older fills. A 30-second TTL alone cannot bound staleness if a lagging replica can refill an old record. When lag exceeds the budget, read from the primary or decline the lookup.

## Failure and monitoring

A viral link can dominate one shard even when the overall key distribution is uniform. Replicate hot entries in small local caches with bounded lifetimes. Use request coalescing, admission limits and gradual warming after a restart. If the analytics queue is down, preserve redirects and record dropped-event estimates. For exact billing analytics that trade-off would need a durable event path.

Reject unsafe URL schemes, audit ownership changes and rate-limit creation. Define how long a region can serve with a disconnected deny list. If disabling a dangerous destination takes priority, an edge that loses a fresh policy snapshot must stop serving affected links. Track p99 redirect latency by region, cache hit rate, negative lookups, replica lag, invalidation delay, code collisions and analytics queue age.

## Interview questions

### What happens immediately after a region fails?

A replacement writer needs the latest accepted reservations before assigning new codes. Fence the old writer and reconcile missing history. During uncertainty serve known safe reads and temporarily reject creates instead of risking two owners for one code.

### Why keep the original URL in the request receipt?

The live destination can change after publication. Comparing a replay to that mutable value could reject the original request. The receipt preserves exactly what the publisher requested at creation.

### How would custom aliases change the design?

Use the same uniqueness constraint, define case and normalization rules, and reserve service paths. If a chosen alias is unavailable, report a conflict. Automatically generating a different alias would violate the caller's intent.

## Revision

Estimate cold-cache traffic as well as steady state. Separate code uniqueness from retry identity. Never recycle a printed link. Use temporary redirects for mutable targets, version cache fills, and keep analytics failures off the redirect path.
