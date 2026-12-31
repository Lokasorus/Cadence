{"id": "serial", "p": "book", "g": "DBMS", "title": "Serializability", "level": "Advanced", "tags": ["Turning an interleaving into an ordering proof", "DBMS"], "prerequisites": "Conflicting reads and writes", "related": ["locking", "concurrency"], "sources": {"Lock Based Concurrency Control Protocol in DBMS - GeeksforGeeks": "https://www.geeksforgeeks.org/dbms/lock-based-concurrency-control-protocol-in-dbms/", "PostgreSQL: Documentation: 19: 13.2. Transaction Isolation": "https://www.postgresql.org/docs/current/transaction-iso.html", "DBMS Tutorial - GeeksforGeeks": "https://www.geeksforgeeks.org/dbms/dbms/"}, "date": "2026-12-31"}

## Turning an interleaving into an ordering proof

A schedule interleaves operations from transactions while preserving each transaction's program order. A serial schedule executes entire transactions one after another. Conflict serializability asks whether swapping neighboring nonconflicting operations could give a serial schedule with the same order for all conflicting pairs.

Two operations conflict when they belong to different transactions, touch the same item and at least one writes. Add an edge from the earlier transaction to the later one. An acyclic graph admits a topological order. A cycle demands incompatible orderings and rules out conflict serializability.

This test uses a single-version read/write model with explicit items. View serializability is broader. Predicate reads, phantoms and multiversion databases require a richer model than comparing visible row names.

```dot
"T1 reads X" -> "T2 writes X"
"T2 reads Y" -> "T1 writes Y"
"T1" -> "T2" -> "T1"
```

## Worked example

T1 reads X. T2 reads Y. T1 writes Y. T2 writes X. On X, T1 must precede T2. On Y, T2 must precede T1. There is no serial order satisfying both. If the two operations of T1 finish first, every conflicting pair instead points from T1 to T2.

## Implementation

Save as `serial.py` and run `python serial.py` with Python 3.11 or newer.

```python
from graphlib import TopologicalSorter,CycleError

def serial_order(schedule):
    graph = TopologicalSorter()
    for i,(tx,op,key) in enumerate(schedule):
        graph.add(tx)
        for prev,action,item in schedule[:i]:
            if prev != tx and item == key and "W" in (op,action):
                graph.add(tx,prev)
    try:
        return tuple(graph.static_order())
    except CycleError:
        return None

bad = [(1,"R","X"),(2,"R","Y"),(1,"W","Y"),(2,"W","X")]
good = [bad[i] for i in [0,2,1,3]]
print(serial_order(bad),serial_order(good))
assert serial_order(bad) is None
assert serial_order(good)==(1,2)
```

```text
None (1, 2)
```

## Reading the result

TopologicalSorter.add takes a node followed by prerequisites. An earlier conflicting transaction is a prerequisite of the later one. Reversing both arguments on every edge would preserve cycle detection but reverse valid orders. Comparing all operation pairs costs O(m²) for m actions. Tracking preceding writers and readers per item can avoid many unrelated comparisons.

## A second case · Schedules, serializability and two-phase locking

To test conflict serializability, create one vertex per transaction. Add an edge from an earlier operation’s transaction to a later one’s if they access the same item and at least one writes. An acyclic graph admits a serial order. Two-phase locking separates lock acquisition from release.

T1 reads X before T2 writes X, giving T1 to T2. T2 reads Y before T1 writes Y, giving the reverse edge. The cycle prevents conflict serialization. In the independent-row model, ten writers spread over four rows leave six waiting.

Even a serializable locking protocol can deadlock. A consistent acquisition order or detection and retry can restore progress.

## Interview questions

### Do two reads of the same row conflict?

Neither changes the value, so exchanging them creates no read/write conflict under the stated model.

### Can a serializable schedule be unsafe to recover?

Yes. A transaction can read another's uncommitted write and commit first. If the writer aborts, the reader relied on invalid data. Recoverability requires additional commit-order discipline.

### Does a cycle here prove a database deadlock?

No. These edges represent observed precedence, whereas a wait-for graph describes current blocking. An invalid schedule may have completed with nobody waiting.

## Revision

Draw only same-item cross-transaction edges involving a write. An acyclic graph gives a serial witness. Explain the limits of the schedule model.
