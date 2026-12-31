{"id": "case-cache", "p": "system", "g": "Case studies", "title": "Distributed cache", "level": "Advanced", "tags": ["Move a hot cache shard while readers are still filling it", "Case studies"], "prerequisites": "Sharding, cache-aside and versioned updates", "related": ["hld-dist-cache", "hld-invalidation", "hld-ring"], "sources": {"Microsoft Azure · Cache-aside": "https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside", "Azure · Caching guidance": "https://learn.microsoft.com/en-us/azure/architecture/best-practices/caching", "Cloudflare · Probabilistic cache revalidation": "https://blog.cloudflare.com/sometimes-i-cache/"}, "date": "2027-01-01"}

## Move a hot cache shard while readers are still filling it

An online catalog adds a cache node before an admissions sale. Reassigning a shard changes where clients read a popular course card. During migration, a worker that began a database read before a price update returns late and tries to repopulate the old node. A reader using the new placement can also fall back to the old entry. A correct invalidation on only one node might leave stale data visible through the other.

The earlier distributed caching chapter covers placement and access basics. This hypothetical case focuses on changing placement under concurrent fills. Assume immutable versioned catalog rows, a durable source of truth and a cache that may evict data. Browse responses tolerate bounded staleness. Checkout always rereads authoritative terms.

```dot
"Reader starts version 4" -> "Slow fill"
"Writer installs version 5" -> "New cache invalidated"
"Slow fill" -> "Old cache contains 4"
"New cache invalidated" -> "Fallback finds 4"
```

## Maintain separate placement and content versions

A placement directory stores `shard(id,epoch,primary,previous,phase)`. Clients attach the epoch to operations. A newer placement can reject writes from an earlier mapping. Each catalog row has a separate content version. Store `entry(key,version,value,expiry)` and a minimum acceptable version for invalidated keys. Reject a fill below that boundary even when the value slot is empty.

During migration publish a dual-read phase. `GET /cards/K` checks the new owner first. Consult the previous owner only when the record satisfies the current freshness requirement. Copy eligible fallback values into the new owner under the same version guard. Otherwise coalesce a source lookup and populate conditionally. `PUT /cards/K` commits the source and a versioned invalidation obligation. Apply the invalidation to all readable placements and retain its boundary through the maximum outstanding fill lifetime.

A known source version from a user's write can accompany a read. For other readers, asynchronous invalidation still leaves a delay. This design does not promise linearizable cached reads. Drain old routing generations, verify coverage and then retire fallback. Do not let cache outages generate unlimited database concurrency.

```dot
"Placement epoch 2" -> "New owner"
"New owner" -> "Check old owner" [label="miss"]
"Check old owner" -> "Version guard"
"Version guard" -> "Promote eligible copy"
"Version guard" -> "Read source" [label="stale"]
"Invalidation log" -> "Version guard"
```

## Worked example

At 80,000 lookups/s with 2 KB values, peak payload is 160 MB/s. A 98% hit ratio sends 1,600/s to the source. If migration lowers it to 90%, source demand rises to 8,000/s. Ten million entries occupy 20 GB before metadata. Moving one quarter in ten minutes requires about 8.33 MB/s of copying even without user traffic.

The program models one shard and one key. A shared minimum version represents an already delivered invalidation. The directory rejects a delayed fill from the old placement and a current-placement fill carrying old content.

## Implementation

Save as `case-cache.py` and run `python case-cache.py` with Python 3.11 or newer.

```python
class Migration:
    def __init__(self):
        self.epoch = 1
        self.owner, self.previous = "A", None
        self.nodes = {"A": (4, "old")}
        self.floor = 0
        self.source = (4, "old")

    def move(self, owner):
        self.epoch += 1
        self.previous, self.owner = self.owner, owner

    def fill(self, epoch, row):
        if epoch != self.epoch or row[0] < self.floor:
            return False
        current = self.nodes.get(self.owner)
        if current and current[0] > row[0]:
            return False
        self.nodes[self.owner] = row
        return True

    def read(self):
        for node in (self.owner, self.previous):
            row = self.nodes.get(node)
            if row and row[0] >= self.floor:
                self.fill(self.epoch, row)
                return row
        if not self.fill(self.epoch, self.source):
            raise RuntimeError("source behind")
        return self.source

cache = Migration()
delayed = cache.source
cache.move("B")
print("warm", cache.read())
cache.source = (5, "updated")
cache.floor = max(cache.floor, 5)
cache.nodes.pop("B")
print("old placement", cache.fill(1, delayed))
print("old content", cache.fill(2, delayed))
assert cache.read() == (5, "updated")
cache.previous = None
print("cutover", cache.read())
```

```text
warm (4, 'old')
old placement False
old content False
cutover (5, 'updated')
```

## Reading the result

B first warms from A. The invalidation raises the floor to five even though A still stores four. Both delayed operations fail. A later miss bypasses the stale fallback and fetches the current source. Two map probes take expected constant time here. Real cost includes network hops, coordination and the source fill. Store version boundaries independently from evictable values if correctness depends on them.

Track fallback rate, rejected fills, source saturation and cache bytes by tenant. Scope every key to the relevant viewer permissions or cache only public data. A cold cutover avoids dual reads but requires adequate source headroom and deliberate prewarming.

## Interview questions

### Can placement epoch alone prevent stale values?

A current client can receive an old source read. Content version and placement generation answer different questions.

### Why retain an invalidation marker after deleting a value?

An in-flight reader can otherwise see an empty slot and reinstall an older result. The marker carries the minimum version across the empty interval.

### When can the old node be retired?

Confirm clients have moved, delayed operations cannot write through obsolete routes, the new owner is warm enough and the source can absorb remaining misses.

## Revision

Track both key ownership and content freshness. Guard fallback and fills, preserve invalidation evidence and measure source pressure during movement.
