{"id": "hld-locks", "p": "system", "g": "Distributed systems", "title": "Distributed locks", "level": "Advanced", "tags": ["Make an expired lock holder harmless at the storage boundary", "Distributed systems"], "prerequisites": "Leases, conditional updates and atomic transactions", "related": ["hld-leader", "hld-queues"], "sources": {"Martin Kleppmann · How to do distributed locking": "https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html", "AWS Builders’ Library · Leader election": "https://aws.amazon.com/builders-library/leader-election-in-distributed-systems/", "etcd · API concepts": "https://etcd.io/docs/v3.6/learning/api/"}, "date": "2027-01-01"}

## Make an expired lock holder harmless at the storage boundary

Two workers regenerate a timetable. Worker A acquires a ten-second lease, computes for a second and pauses for fifteen more. Worker B acquires the expired lease and publishes a newer schedule. When A resumes it still holds the old bytes and can overwrite B. Checking the expiry immediately before sending cannot eliminate a delay between the check and storage.

A distributed lock names a resource and grants temporary ownership. Expiration permits recovery after a crash. A fencing token is a monotonically increasing ownership number carried with every protected operation. The storage system remembers the highest token it has accepted and rejects older requests. A random owner ID helps release the right lease but cannot tell storage which request is newer.

```dot
"Lease 7 pauses" -> "Lease 8 publishes"
"Lease 8 publishes" -> "Delayed write 7"
"Delayed write 7" -> "New schedule lost"
```

## Combine the comparison and publication

`POST /leases/timetable` asks a strongly consistent coordinator for `lease(resource,owner,epoch,deadline)`. Grant only when ownership is available. Increment a durable counter on each grant even after release. Renew and release only for a matching owner and epoch. Use coordinator time for expiry and fail closed on ambiguous ownership.

`PUT /timetable/current` includes the epoch and a versioned object reference. The database compares and advances `published(resource,highestEpoch,reference)` atomically. The example permits exactly one publication per grant, so it requires a strictly greater epoch. For many writes in one lease, order them with an additional sequence. `GET /timetable/current` resolves the published reference, leaving failed uploads unreachable for later cleanup.

```dot
"Grant 7" -> "Delayed update"
"Grant 8" -> "Publish epoch 8"
"Publish epoch 8" -> "Stored maximum 8"
"Delayed update" -> "Compare with 8"
"Stored maximum 8" -> "Compare with 8"
"Compare with 8" -> "Reject 7"
```

## Worked example

Assume 10,000 active locks renewed every five seconds. That is 2,000 renewals/s on average. At 250 bytes per request, payload is 500 KB/s. If all timers align, a single second may see 10,000 requests. The current 160-byte records take about 1.6 MB before indexes and replicated history. Distribute renewal times and size the coordinator for bursts.

SQLite serializes lease acquisition for this trace. Time is an explicit logical input. The protected update checks its own maximum even when the previous owner believes its lease is still valid.

## Implementation

Save as `hld-locks.py` and run `python hld-locks.py` with Python 3.11 or newer.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE lease(id TEXT PRIMARY KEY, owner TEXT, epoch INTEGER, until_s INTEGER);
INSERT INTO lease VALUES('T','',0,0);
CREATE TABLE published(id TEXT PRIMARY KEY, epoch INTEGER, ref TEXT);
INSERT INTO published VALUES('T',0,'original');
""")

def acquire(owner, now):
    with db:
        row = db.execute("""UPDATE lease SET owner=?,epoch=epoch+1,until_s=?
             WHERE id='T' AND until_s<=? RETURNING epoch""",
             (owner, now + 10, now)).fetchone()
        return row[0] if row else None

def publish(epoch, ref):
    with db:
        return db.execute("""UPDATE published SET epoch=?,ref=?
             WHERE id='T' AND epoch<?""", (epoch, ref, epoch)).rowcount

a = acquire("A", 0)
assert acquire("B", 9) is None
b = acquire("B", 10)
assert (a, b) == (1, 2)
print("new", publish(b, "object-B"))
print("late", publish(a, "object-A"))
with db:
    assert db.execute("""UPDATE lease SET until_s=0
       WHERE owner='A' AND epoch=?""", (a,)).rowcount == 0
print(db.execute("SELECT epoch,ref FROM published").fetchone())
```

```text
new 1
late 0
(2, 'object-B')
```

## Reading the result

B's publication advances the maximum to two. Both A's stale write and its late release affect zero rows. A token comparison alone only excludes older writes after the newer fence has reached storage. To forbid every write after expiry, enforce the current lease and deadline at the same authority as the write or install a new fence before relying on the new owner.

Indexed updates are roughly logarithmic in resources. One heavily contested resource still serializes. Authenticate grants so a caller cannot invent a larger token. Monitor contention, renewal failures and stale rejections. For a single row, an ordinary conditional version update often provides the desired protection without a separate lock service.

## Interview questions

### Would a longer lease eliminate the race?

Any finite lease can be exceeded by a sufficiently long pause. Increasing it also delays takeover after a real crash.

### Why avoid deleting the counter on release?

Reusing small values lets old delayed operations appear newer than legitimate work, or causes the resource to reject new owners indefinitely.

### What if a downstream service cannot compare epochs?

Publish through an authority it can consult, use immutable objects with a guarded pointer or redesign the effect around a supported idempotency contract. A client-side lock alone cannot guarantee exclusion there.

## Revision

Distinguish ownership from enforcement. Carry monotonically increasing grants to the resource, reject stale effects atomically and design explicit recovery after pauses.
