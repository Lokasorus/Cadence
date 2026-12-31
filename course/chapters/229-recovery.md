{"id": "recovery", "p": "book", "g": "DBMS", "title": "Recovery", "level": "Advanced", "tags": ["Why the log must reach storage first", "DBMS"], "prerequisites": "Transactions, disk and memory", "related": ["acid", "filesystem"], "sources": {"Log based Recovery in DBMS - GeeksforGeeks": "https://www.geeksforgeeks.org/dbms/log-based-recovery-in-dbms/", "PostgreSQL: Documentation: 19: 28.3. Write-Ahead Logging (WAL)": "https://www.postgresql.org/docs/current/wal-intro.html", "Journaling or write-ahead logging - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/journaling-or-write-ahead-logging/"}, "date": "2026-12-31"}

## Why the log must reach storage first

Database pages change in memory. Writing all changed pages at every commit would scatter small writes across many locations. Write-ahead logging records changes in a sequential log. Under durable synchronous commit, the required log records including commit must reach stable storage before acknowledging success. A dirty page must not reach durable storage before the log needed to recover it.

A checkpoint establishes a recovery starting point and bounds some replay work. It need not mean every transaction stopped or every dirty page was flushed. A recovery algorithm must know which changes the checkpoint already contains. Log sequence numbers identify a position in history and can prevent applying an older change over newer data.

The model below is deliberately redo-only. Its snapshot contains only committed data. Engines that can persist uncommitted changes also need a way to undo or hide them.

```dot
"Update in memory" -> "Append change" -> "Persist commit record" -> "Acknowledge"
"Checkpoint" -> "Restart from snapshot" -> "Replay committed changes"
"Persist commit record" -> "Replay committed changes"
```

## Worked example

The checkpoint holds A=10 and B=5. T1 writes A=7 and B=8, then commits. T2 writes A=99 without a durable commit. After the crash recover T1's complete changes and ignore T2. Replaying the same log should not apply the transfer twice.

## Implementation

Save as `recovery.py` and run `python recovery.py` with Python 3.11 or newer.

```python
log = [("T1","A",7),("T1","B",8),("T1","COMMIT",None),("T2","A",99)]
def recover(snapshot,records):
    result = dict(snapshot)
    committed = {tx for tx,key,_ in records if key=="COMMIT"}
    for tx,key,value in records:
        if tx in committed and key!="COMMIT":
            result[key] = value
    return result

base = {"A":10,"B":5}
for length in range(len(log)+1):
    restored = recover(base,log[:length])
    print(length,restored)
    assert sum(restored.values())==15
assert restored=={"A":7,"B":8}
assert recover(restored,log)==restored
```

```text
0 {'A': 10, 'B': 5}
1 {'A': 10, 'B': 5}
2 {'A': 10, 'B': 5}
3 {'A': 7, 'B': 8}
4 {'A': 7, 'B': 8}
```

## Reading the result

The first pass recognizes committed transaction IDs. The second applies their after-images in order. Absolute assignments make replay idempotent for this fixture. A raw “subtract three” operation would require a replay guard. The two scans cost O(r) for r log records, plus snapshot copying. Real logs also need checks for incomplete records and explicit recovery metadata.

## A second case · WAL, checkpoints and recovery

A write-ahead log records changes in order. Before a modified page reaches persistent storage, its corresponding log records must be durable. A commit can become durable before every changed page has been flushed. Checkpoints narrow the work needed after a restart.

The model saves a complete snapshot every 25 changes. A crash after change 68 starts from snapshot 50 and replays 18 changes. After change 75, a completed snapshot there leaves no tail. The result jumps at checkpoint boundaries.

Production checkpoints may overlap ongoing writes. Actual recovery can start earlier and must distinguish committed changes from incomplete work according to the engine’s protocol.

## Interview questions

### Why can a commit succeed before every data page is written?

Durable log records contain enough information to reconstruct missing updates under the engine's recovery protocol.

### Can a checkpoint replace a backup?

A checkpoint normally shares the database's failure domain. Media loss can destroy both. Restoring earlier versions requires independent backups and the necessary log history.

### What if a client loses the commit response?

The database may recover the transaction successfully even though the caller saw a timeout. Use an operation receipt or reconciliation query to distinguish retry from a new action.

## Revision

Order log durability before page persistence and commit acknowledgement. State whether the design needs redo, undo or visibility checks, then test crash boundaries.
