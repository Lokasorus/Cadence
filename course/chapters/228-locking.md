{"id": "locking", "p": "book", "g": "DBMS", "title": "Locking", "level": "Advanced", "tags": ["Holding a lock long enough", "DBMS"], "prerequisites": "Transactions and deadlocks", "related": ["serial", "deadlock"], "sources": {"Lock Based Concurrency Control Protocol in DBMS - GeeksforGeeks": "https://www.geeksforgeeks.org/dbms/lock-based-concurrency-control-protocol-in-dbms/", "PostgreSQL: Documentation: 19: 13.3. Explicit Locking": "https://www.postgresql.org/docs/current/explicit-locking.html", "What is Multi-Version Concurrency Control (MVCC) in DBMS? - GeeksforGeeks": "https://www.geeksforgeeks.org/dbms/what-is-multi-version-concurrency-control-mvcc-in-dbms/"}, "date": "2026-12-31"}

## Holding a lock long enough

Two clients reserve adjacent seats. Both must claim the complete pair or neither. Checking one seat, releasing its lock and then checking the other lets a competitor alter the first before the decision is complete. Lock duration matters as much as lock type.

In the textbook shared/exclusive model, several shared readers can coexist. An exclusive holder conflicts with any other holder on the same item. Two-phase locking first grows the lock set, then shrinks it. After releasing any lock the transaction cannot acquire a new one. Strict 2PL additionally retains exclusive locks through commit or abort. Holding all locks until completion is often called rigorous 2PL.

Real systems combine different lock modes and versioned reads. A PostgreSQL row lock does not generally prevent an ordinary SELECT from reading an earlier visible version. Distinguish the abstract compatibility table from the specific database contract.

```dot
"Acquire shared A" -> "Acquire exclusive B" -> "Last acquisition" -> "Release A" -> "Commit and release B"
"Release A" -> "Further acquisition forbidden"
```

## Worked example

Transaction 1 and 2 both hold shared access to A. A third transaction requests exclusive A and must wait. Once the two readers release, transaction 3 succeeds. Transaction 1 now attempts to acquire B. Despite B being free, the two-phase rule rejects the late acquisition.

## Implementation

Save as `locking.py` and run `python locking.py` with Python 3.11 or newer.

```python
holders, shrinking = {},set()
def acquire(tx,item,mode):
    if tx in shrinking:
        raise ValueError("already shrinking")
    locks = holders.setdefault(item,{})
    if any(other!=tx and "X" in (held,mode) for other,held in locks.items()):
        return False
    locks[tx] = mode
    return True

def release(tx,item):
    del holders[item][tx]
    shrinking.add(tx)

assert acquire(1,"A","S") and acquire(2,"A","S")
print("writer admitted",acquire(3,"A","X"))
release(1,"A")
release(2,"A")
assert acquire(3,"A","X")
try:
    acquire(1,"B","S")
except ValueError as e:
    print(e)
else:
    raise AssertionError("phase rule missed")
```

```text
writer admitted False
already shrinking
```

## Reading the result

The function returns false instead of actually blocking. The caller retries after releases. The simulation covers simple shared and exclusive acquisition without upgrades, downgrades or a wait queue. Checking h existing holders costs O(h). A production lock manager must coordinate its own state and handle cancellation and deadlock recovery.

## A second case · MVCC, snapshots and vacuum

Multiversion concurrency control preserves enough row history for readers to select a visible version according to their snapshot. A newer committed update can coexist with a reader’s older view. Cleanup can reclaim versions only when no supported snapshot or other retention requirement still needs them.

Start with one row and apply 12 updates while cleanup is deferred. There are 13 versions, one current and 12 superseded. After old snapshots finish, cleanup can reclaim eligible space for reuse without necessarily shrinking the file.

Snapshot isolation can allow write skew. Two readers can each see two staff on call and update different rows, leaving nobody on call.

## Interview questions

### Why does 2PL imply conflict serializability?

Order transactions by their final acquisition, the lock point. A conflicting successor cannot acquire its incompatible lock until its predecessor releases, which occurs after the predecessor's lock point.

### Can compliant transactions deadlock?

Yes. T1 holds A and asks for B while T2 holds B and asks for A. Both are still growing. Consistent acquisition order can prevent this cycle.

### Why might locking every currently matching row be insufficient?

An insert can introduce a new row satisfying the predicate. Range protection or a serializable isolation mechanism must cover the predicate if that affects correctness.

## Revision

Check compatibility, acquisition phase, release timing and predicate coverage separately. Serializability does not guarantee progress.
