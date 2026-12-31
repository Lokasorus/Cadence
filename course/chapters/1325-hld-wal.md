{"id": "hld-wal", "p": "system", "g": "Databases", "title": "Write-ahead logging", "level": "Advanced", "tags": ["Recover committed edits when data pages lag behind", "Databases"], "prerequisites": "Database pages, commits and crash recovery", "related": ["recovery", "hld-acid", "hld-db-replication"], "sources": {"PostgreSQL: Documentation: 19: 28.3. Write-Ahead Logging (WAL)": "https://www.postgresql.org/docs/current/wal-intro.html", "PostgreSQL · Standby servers": "https://www.postgresql.org/docs/current/warm-standby.html"}, "date": "2026-12-31"}

## Recover committed edits when data pages lag behind

A grade editor changes a score from 70 to 80. The database replies that the transaction committed, yet the table page on disk still contains 70. This can be safe if enough information to recover 80 has already reached durable storage. Writing every modified table and index page synchronously for each transaction can turn a small change into several random writes. Write-ahead logging separates the durability of the change from the later placement of its data pages.

A log sequence number, or LSN, identifies a position in a write-ahead log. Before a dirty data page reaches persistent storage, the log must be durable through the changes represented on that page. For a synchronous local commit, the system waits for the required commit record to become durable before reporting success. Exact record formats, visibility rules and recovery steps depend on the database.

```dot
"Edit in memory" -> "Reply before durable record"
"Reply before durable record" -> "Crash"
"Crash" -> "Only old score remains"
```

## Distinguish flushing, checkpointing and replay

`PUT /grades/{id}` checks editor rights, validates an expected revision and commits `grade(id,revision,score)` with an audit row. `GET /grades/{id}` reads the committed result. At a lower layer, a log flush can cover several commits together. A checkpoint establishes a recovery starting point under engine-specific rules and helps bound replay work. Flushing a log does not by itself copy every changed page to its final location.

The fixture uses a deliberately simple redo-only policy. Uncommitted page changes never reach the durable page store. Committed transactions contain full replacement values and each page stores its last applied record position. Recovery can skip an update already reflected in that page. Engines that persist uncommitted changes need additional undo or visibility mechanisms. This model cannot be substituted for those recovery algorithms.

```dot
"Append change" -> "Append commit"
"Append commit" -> "Flush log"
"Flush log" -> "Acknowledge"
"Flush log" -> "Write page later"
"Durable log" -> "Crash replay" -> "Recovered page"
```

## Worked example

The log contains transaction A changing the score to 80 and committing, B changing it to 90 without committing, and C changing a separate page and committing. Start with the second page already persisted through C's change. After recovery the score must be 80. Replaying the same records again must apply no additional changes.

Assume 5,000 commits/s at 600 log bytes each. Peak log generation is 3 MB/s. A ten-minute interval produces 1.8 GB. At an effective replay rate of 60 MB/s, reading and applying that volume alone would take about 30 seconds. Actual restart also depends on checkpoint position, random page I/O and recovery work.

## Implementation

Save as `hld-wal.py` and run `python hld-wal.py` with Python 3.11 or newer.

```python
# position, transaction, page, replacement value
log = [(1,"A","score",80), (2,"A",None,None),
       (3,"B","score",90), (4,"C","count",2), (5,"C",None,None)]

def redo(pages, durable):
    committed = {tx for pos,tx,page,value in durable if page is None}
    applied = 0
    for pos,tx,page,value in durable:
        if page is None or tx not in committed:
            continue
        previous = pages.get(page, (0,None))
        if previous[0] < pos:
            pages[page] = (pos,value)
            applied += 1
    return applied

disk = {"score":(0,70), "count":(4,2)}
print("applied", redo(disk,log))
print(sorted(disk.items()))
print("second pass", redo(disk,log))
assert disk["score"] == (1,80)
early = {"score":(0,70)}
assert redo(early,log[:1]) == 0
assert early["score"] == (0,70)
```

```text
applied 1
[('count', (4, 2)), ('score', (1, 80))]
second pass 0
```

## Reading the result

A's commit authorizes its earlier replacement. B has no commit and remains invisible in this exercise. C already has the right page position. In the shortened prefix A has not committed, so recovery preserves 70. Two passes through n records take expected O(n) time with a hash set of committed transactions. Real systems use bounded recovery metadata, validated log records and supported checkpoint procedures.

Monitor flush latency, retained log bytes, checkpoint write pressure and replay rate. A stalled consumer can retain old segments until storage fills. Follow the engine's supported retention and recovery policy. Protect logs because they can contain sensitive data. Rehearse restoration from a base backup plus the required log sequence and verify application invariants afterward.

## Interview questions

### Why can one flush commit many transactions?

An ordered log contains several commit records before a durable boundary. Advancing the boundary through all of them can satisfy their local durability waits together. Grouping improves throughput but can add waiting time.

### Does a checkpoint replace a backup?

A checkpoint helps restart a database with its storage intact. Recovery from lost storage needs independently retained data and the right log history. Test both scenarios.

### Why is a page position useful during repeated recovery?

Recovery itself can be interrupted after some pages have been written. A page carrying an already applied position can skip the corresponding earlier redo records, provided the engine's page and log invariants hold.

## Revision

Persist the recovery evidence before dependent pages, acknowledge at the configured durability boundary and test recovery from more than one crash point.
