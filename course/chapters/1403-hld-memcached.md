{"id": "hld-memcached", "p": "system", "g": "Caching", "title": "Memcached", "level": "Intermediate", "tags": ["Refresh a cached summary without overwriting a newer value", "Caching"], "prerequisites": "Byte strings, shared caches and concurrent writers", "related": ["hld-redis", "hld-ring"], "sources": {"Memcached · Basic text protocol": "https://docs.memcached.org/protocols/basic/", "Memcached · User guide": "https://docs.memcached.org/userguide/", "Memcached · Performance": "https://docs.memcached.org/serverguide/performance/"}, "date": "2027-01-01"}

## Refresh a cached summary without overwriting a newer value

Two catalog workers read a course summary and start regenerating its thumbnail metadata. B finishes first and stores revision nine. A finishes later with revision eight. An unconditional set would make the shared cache move backward. Memcached offers a conditional operation for a narrower question. Has this particular cached item changed since the caller inspected it?

Memcached stores opaque bytes under keys. The application owns serialization and normally chooses a server through its client library. A basic deployment spreads items across independent nodes. Losing a node can cause many misses at once. Keep the durable `course(id,revision,thumbnail)` record in the catalog. Store a public projection with a limited lifetime. Avoid treating a cache acknowledgement as durable evidence that an edit was saved.

```dot
"A reads revision 7" -> "Slow render 8"
"B reads revision 7" -> "Fast render 9"
"Fast render 9" -> "Cache now 9"
"Slow render 8" -> "Late SET overwrites 9"
"Cache now 9" -> "Late SET overwrites 9"
```

## Identify which version is being compared

A gets request returns the item together with a CAS token when the server supports CAS. A cas command supplies the observed token. If another client has modified the item, the old token fails. If the item disappeared, the operation reports a missing item. The token identifies the cached item's state. The database revision inside the value answers a different question about the source.

For `GET /courses/7/summary` load a missing projection from the source. An editor updates the authoritative row before publishing a refresh. Competing refreshers compare the source revisions and use conditional replacement. If the item changed, reread it before choosing whether to retry. If it disappeared, reload the current source before trying add. Never keep resubmitting the same stale payload with newer tokens.

```dot
"Read cache token 1" -> {"A prepares 8" "B prepares 9"}
"B prepares 9" -> "CAS succeeds"
"CAS succeeds" -> "Token 2"
"A prepares 8" -> "CAS with token 1"
"Token 2" -> "CAS with token 1"
"CAS with token 1" -> "Conflict: reread"
```

## Worked example

Both workers observe the first token. B stores nine and advances the item token. A's attempted update returns EXISTS. Eviction between gets and cas instead returns NOT_FOUND. The following fixture implements the conditional transitions locally. It also constructs a valid basic text-protocol command for a fixed key. The example key and lifetime are constants. The byte length counts encoded bytes, not characters.

Assume two million summaries of 800 bytes across four evenly loaded nodes. The raw payload averages 400 MB per node before keys and allocation overhead. At 20,000 peak reads/s, a full hit workload transfers 16 MB/s. Losing one node can send roughly 5,000 extra reads/s to the catalog if those keys are equally popular.

## Implementation

Save as `hld-memcached.py` and run `python hld-memcached.py` with Python 3.11 or newer.

```python
class Items:
    def __init__(self):
        self.entries = {}
        self.serial = 0

    def store(self, key, value):
        self.serial += 1
        self.entries[key] = (value, self.serial)

    def gets(self, key):
        return self.entries.get(key)

    def cas(self, key, token, value):
        old = self.gets(key)
        if old is None:
            return "NOT_FOUND"
        if old[1] != token:
            return "EXISTS"
        self.store(key, value)
        return "STORED"

def command(token, text):
    payload = text.encode("utf-8")
    header = f"cas course:7 0 60 {len(payload)} {token}\r\n"
    return header.encode("ascii") + payload + b"\r\n"

cache = Items()
cache.store("course:7", b"7")
_, a = cache.gets("course:7")
_, b = cache.gets("course:7")
print(cache.cas("course:7", b, b"9"))
print(cache.cas("course:7", a, b"8"))
value, token = cache.gets("course:7")
assert value == b"9"
print(command(token, "Caf\u00e9"))
del cache.entries["course:7"]
print(cache.cas("course:7", token, b"10"))
cache.store("course:7", b"11")
assert cache.cas("course:7", token, b"8") == "EXISTS"
```

```text
STORED
EXISTS
b'cas course:7 0 60 5 2\r\nCaf\xc3\xa9\r\n'
NOT_FOUND
```

## Reading the result

The command shows a five-byte value even though the label has four characters. The closing line ending is framing and is excluded from that count. The fixture allocates fresh tokens on recreation. A real client must treat tokens as opaque and scoped to the selected cache item. This program does not run a daemon, expire items on a clock or reproduce a server's allocator.

Expected map access is O(1) for bounded keys and framing takes O(payload bytes). Limit retries under contention and monitor CAS conflicts, missing items, memory pressure and per-node hit rates. Keep the cache accessible only to authorized application services. If a node fails, restrict fallback work and warm replacement capacity gradually.

## Interview questions

### Why can CAS still install a stale database value?

The item might be unchanged in Memcached while the authoritative row was edited elsewhere. Match the source revision as well or key the projection by an immutable revision.

### What is the difference between add and cas?

Add installs only when a key is absent. CAS expects the item to exist and match a previous observation. Either operation can fail normally under concurrency.

### How should you handle a hot summary that repeatedly loses CAS?

Stop looping after a small budget. Prefer an already current value or let one refresh worker regenerate it. Avoid paying for expensive rendering on every conflict and inspect why that one key is changing so often.

## Revision

Use conditional replacement to guard a cache observation. Use a source revision to judge freshness and verify encoded length at the protocol boundary.
