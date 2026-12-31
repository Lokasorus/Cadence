{"id": "hld-replication", "p": "system", "g": "Distributed systems", "title": "Replication", "level": "Advanced", "tags": ["Recover a replica from a snapshot and a moving log", "Distributed systems"], "prerequisites": "Write-ahead logs, epochs and leader changes", "related": ["hld-db-replication", "hld-raft", "hld-locks"], "sources": {"PostgreSQL · Log shipping standby servers": "https://www.postgresql.org/docs/current/warm-standby.html", "Ongaro and Ousterhout · In Search of an Understandable Consensus Algorithm": "https://raft.github.io/raft.pdf", "AWS Builders’ Library · Leader election": "https://aws.amazon.com/builders-library/leader-election-in-distributed-systems/"}, "date": "2027-01-01"}

## Recover a replica from a snapshot and a moving log

A replacement search worker needs a copy of an index while the writer continues accepting changes. Copying the files and subscribing to updates afterward can miss every change that occurred during the copy. Subscribing first and blindly replaying everything can apply an increment twice. A replica needs a precise relationship between the state in its snapshot and the first operation it should apply.

Replication maintains additional copies of state across independent failure domains. A leader can distribute a sequence of deterministic operations, physical changes or complete snapshots. In this design the snapshot contains the effects of every committed operation through a specified position. A follower installs it and applies the ordered suffix. This chapter focuses on bootstrap, continuity and cutover across services. The database chapter covers the separate choice of database read routing and acknowledgement policy.

```dot
"Copy starts at 40" -> "Writer commits 41"
"Writer commits 41" -> "Writer commits 42"
"Writer commits 42" -> "Subscribe from 43"
"Subscribe from 43" -> "Gap in new index"
```

## Publish a verifiable installation boundary

`GET /snapshots/latest` returns `snapshot(id,history,lastPosition,format,parts)`. Pin the required log range before releasing the snapshot capture point. Copy immutable parts to staging and verify their integrity and version. Install the snapshot and its applied position together. `GET /changes?after=40` must either return a continuous history following that position or indicate that the requested range has expired.

Each `change(history,position,key,delta)` comes from an authenticated source. Persist the update and position in the same local transaction. Ignore already-applied positions from that same immutable history, stop at a gap and refuse a different lineage unless an authorized transition establishes continuity. Two unrelated leaders can assign the same numeric offset. Fence the old writer during failover. Open a replica for traffic only after it reaches the required serving point.

```dot
"Snapshot through 40" -> "Stage and verify"
"Retain changes 41 onward" -> "Replay suffix"
"Stage and verify" -> "Replay suffix"
"Replay suffix" -> "Atomic data and cursor"
"Atomic data and cursor" -> "Ready at 43"
```

## Worked example

A 60 GB snapshot crossing a 100 MB/s link takes at least 600 seconds. At a peak change rate of 20 MB/s the writer creates another 12 GB during that copy. If replay sustains 50 MB/s while 20 MB/s keeps arriving, the net catch-up rate is 30 MB/s and another 400 seconds are needed. Log retention must cover the oldest required position through recovery plus retries. If replay falls below the input rate, waiting longer cannot close the gap.

The program starts with one installed counter and cursor. It uses a transaction to test duplicate delivery, interrupted application, a missing operation and an unrelated source. It assumes committed entries in one immutable lineage.

## Implementation

Save as `hld-replication.py` and run `python hld-replication.py` with Python 3.11 or newer.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE replica(history TEXT, pos INTEGER, total INTEGER);
INSERT INTO replica VALUES('main',40,100);
""")

def read():
    return db.execute("SELECT * FROM replica").fetchone()

def apply(source, pos, delta, crash=False):
    with db:
        db.execute("BEGIN IMMEDIATE")
        history, current, total = read()
        if source != history:
            return "wrong history"
        if pos <= current:
            return "duplicate"
        if pos != current + 1:
            return "gap"
        db.execute("UPDATE replica SET total=total+?", (delta,))
        if crash:
            raise RuntimeError("interrupted")
        db.execute("UPDATE replica SET pos=?", (pos,))
        return "applied"

print(apply("main", 42, 3))
try:
    apply("main", 41, 5, True)
except RuntimeError:
    assert read() == ("main", 40, 100)
for change in [("main", 41, 5), ("main", 41, 5), ("old", 42, 9),
               ("main", 42, 3), ("main", 43, -1)]:
    print(apply(*change))
assert read() == ("main", 43, 107)
print(read())
```

```text
gap
applied
duplicate
wrong history
applied
applied
('main', 43, 107)
```

## Reading the result

The early 42 cannot bridge the gap. The interrupted 41 leaves the total and position unchanged. Reapplying 41 increments once. A conflicting lineage has no authority to supply 42. Three valid updates leave 107 at position 43. Replaying k records takes linear work in this single-row model. The production cost depends on indexing, batching and durable flushes.

Monitor snapshot age, retained-log margin, incoming and applied bytes per second and divergence checks. Protect snapshots like production data and expire abandoned staging copies. A cold rebuild from the source is simpler for small derived views. An asynchronous replica can still lose acknowledged changes on promotion if the only up-to-date writer is lost.

## Interview questions

### What if the log has already discarded position 41?

Stop applying that suffix. Fetch a newer consistent snapshot with retained history or restore the missing range from a trusted archive.

### Why persist the applied cursor with the data?

A cursor ahead of data skips work after a crash. Data ahead of the cursor can cause a repeated increment on restart.

### How can a replica show zero network lag and still serve stale reads?

It may have received every record while its apply queue is blocked. Measure received, durable and visible positions independently.

## Revision

Bind snapshots to a history and position. Replay a continuous suffix, keep effects and progress atomic and prove catch-up capacity before cutover.
