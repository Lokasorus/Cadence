{"id": "hld-shard", "p": "system", "g": "Databases", "title": "Sharding", "level": "Advanced", "tags": ["Move a tenant between database owners without accepting stale writes", "Databases"], "prerequisites": "Partitions, durable writes and versioned configuration", "related": ["hld-partition", "hld-db-replication"], "sources": {"Sharding Introduction and Architecture - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/sharding/", "Understand Data Models - Azure Architecture Center | Microsoft Learn": "https://learn.microsoft.com/en-us/azure/architecture/guide/technology-choices/data-store-overview"}, "date": "2026-12-31"}

## Move a tenant between database owners without accepting stale writes

A multi-tenant assessment service outgrows one database writer. Each school mostly reads and updates its own submissions. Sharding distributes different subsets of authoritative data across independent storage owners. Replication can protect each subset separately. Adding a standby copy of one database alone does not distribute ownership of different tenants' writes.

Choose a shard key from the operations that should remain local. `PUT /submissions/{id}` derives school identity from the authenticated principal. Store `submission(school,id,version,answer)` with a unique school and ID pair. `GET /schools/me/submissions` can now read one owner. A global reporting query needs a separate projection or a coordinated query across several shards.

```dot
"School 1" -> "One database"
"School 2" -> "One database"
"School 3" -> "One database"
"One database" -> "Shared write ceiling"
```

## Use a directory with an ownership epoch

A directory maps `school` to a shard and a monotonically increasing epoch. Routers can cache the mapping, but every writer must validate the ownership epoch when committing. Otherwise a stale router can continue writing to a previous owner after migration. The storage decision, including rejection of outdated epochs, must survive process restarts.

For a short planned migration, copy an initial snapshot while the old owner is active, then stop admitting old-owner writes. Drain accepted transactions, replay changes up to the final position and confirm the destination is complete. Activate the destination under a new epoch and publish the mapping. Retain the old data read-only for verification. This sequence deliberately permits a brief write pause to avoid two simultaneous authorities.

```dot
"Router" -> "Directory epoch 2"
"Directory epoch 2" -> "New owner B"
"Old route epoch 1" -> "A rejects stale write"
"Old owner A" -> "Copy and catch up" -> "New owner B"
```

## Worked example

A 120 GB school moves over a path sustaining 100 MB/s. The initial copy takes about 1,200 seconds. At 5 MB/s of change data another 6 GB accumulates. A replay process applying 25 MB/s drains that backlog in 300 seconds while writes continue. Freeze only for final coordination after catching up. At peak 3,000 updates/s of 2 KB each, the destination must handle about 6 MB/s of new payload.

The example models the final ownership boundary for one tenant. A stale client saves the old route, then attempts a write after the move. The new owner accepts the same intended update under the refreshed route.

## Implementation

Save as `hld-shard.py` and run `python hld-shard.py` with Python 3.11 or newer.

```python
class Shard:
    def __init__(self):
        self.epoch = None
        self.rows = {}

    def write(self, epoch, key, expected, body):
        if self.epoch is None or epoch != self.epoch:
            return "refresh route"
        current, _ = self.rows.get(key, (0, ""))
        if current != expected:
            return "version conflict"
        self.rows[key] = (current+1, body)
        return "committed"

a, b = Shard(), Shard()
a.epoch = 1
old = (a,1)
print(a.write(1,17,0,"draft"))
b.rows = a.rows.copy()
assert a.write(1,17,1,"edited") == "committed"
a.epoch = None
assert b.epoch is None
# A full final copy stands in for replay through the freeze position.
b.rows = a.rows.copy()
assert b.rows == a.rows
b.epoch = 2
route = (b,2)
print(old[0].write(old[1],17,2,"final"))
print(route[0].write(route[1],17,2,"final"))
print(a.rows[17], b.rows[17])
assert route[0].write(route[1],17,2,"late") == "version conflict"
```

```text
committed
refresh route
committed
(2, 'edited') (3, 'final')
```

## Reading the result

Epoch protects ownership and row version protects concurrent edits. One cannot replace the other. The source retains revision two while the destination advances to three. A rollback after that write cannot simply point the directory back at A. It needs a new migration carrying B's latest changes under another epoch.

Expected lookup cost is constant in the fixture. Copying n records costs O(n) time and storage. A production implementation needs a durable, coordinated directory and an atomic fence on the source. Monitor migration progress, replay lag, stale-route rejections, hot tenants and per-shard latency. Compare counts and checksums at the same snapshot position before cutover.

## Interview questions

### Why prefer a directory over a fixed remainder formula?

A directory can move one large tenant without changing every other route. It introduces metadata that must remain available and consistent during ownership changes.

### How would you handle a single school larger than one shard?

Subdivide by a second dimension such as class or submission range. Keep common transactions together where possible and estimate the fan-out for school-wide reads.

### What if the controller crashes after disabling the source?

Keep a durable migration record and recover by checking the fence, destination position and published epoch. Resume from a known state. Never infer permission to write from the absence of a controller heartbeat.

## Revision

Select a key for locality, distinguish replicas from owners and require each write to prove it reached the current ownership generation.
