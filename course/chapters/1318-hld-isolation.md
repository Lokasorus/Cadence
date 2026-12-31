{"id": "hld-isolation", "p": "system", "g": "Databases", "title": "Isolation", "level": "Advanced", "tags": ["Find a write-skew anomaly that touches different rows", "Databases"], "prerequisites": "Snapshots, concurrent transactions and invariants", "related": ["serial", "concurrency", "hld-transactions"], "sources": {"PostgreSQL: Documentation: 19: 13.2. Transaction Isolation": "https://www.postgresql.org/docs/current/transaction-iso.html", "Isolation In SQLite": "https://sqlite.org/isolation.html"}, "date": "2026-12-31"}

## Find a write-skew anomaly that touches different rows

A lab requires at least one supervisor on duty. Alice and Ben both see two available supervisors and each requests to go off duty. Their updates touch different records. If both decisions rely on the same old snapshot and the database only rejects conflicting writes to the same row, both may commit. Every local decision looked reasonable and the final roster has no supervisor.

Isolation describes what histories concurrent transactions may produce. A dirty read observes an uncommitted change. A nonrepeatable read observes different committed values for the same row across statements. A phantom changes the set matching a predicate. Write skew can occur even when a transaction sees a stable snapshot throughout its execution. The conflict is between a predicate one transaction read and the other transaction's write.

```dot
"Both read count 2" -> {"Alice writes A off" "Ben writes B off"}
"Alice writes A off" -> "Count 0"
"Ben writes B off" -> "Count 0"
```

## Protect the predicate

Store `shift(id,version)` and `assignment(shift_id,supervisor,on_duty)`. `POST /shifts/{id}/leave` checks that the authenticated supervisor belongs to the shift. `GET /shifts/{id}` returns its roster. One repair is to lock a stable shift row before rechecking the count. Another uses an optimistic conditional change to a shared shift version. Every roster mutation must participate, including administrative changes. If the version changed, rerun the entire decision on a new snapshot.

A database offering serializable isolation can instead detect a dangerous dependency pattern or prevent the conflicting execution. A transaction may be aborted and retried. Understand the engine-specific guarantees. Isolation level names do not fully define every implementation. The following local interleaving illustrates a particular snapshot rule and an optimistic repair. It does not attribute that behavior to SQLite.

```dot
"Both observe version 1" -> "A claims version 2"
"A claims version 2" -> "A leaves"
"A leaves" -> "B sees version conflict"
"B sees version conflict" -> "Reload count 1"
"Reload count 1" -> "Keep B on duty"
```

## Worked example

Start with both supervisors on duty at version one. Capture two views before either write. The unguarded model accepts both because each sees one other supervisor. The repaired model accepts Alice, rejects Ben's stale decision and runs his request again. The fresh roster contains only Ben, so the policy denies the second departure.

Suppose a shift has 30 assignments and each assignment costs 80 bytes. A million historical shifts need about 2.4 GB before indexes. At 200 requests/s and 2.4 KB per full roster response the payload is 480 KB/s. If all requests target one shift with a five-millisecond serialized critical section, the ideal limit is already 200 decisions/s before overhead.

## Implementation

Save as `hld-isolation.py` and run `python hld-isolation.py` with Python 3.11 or newer.

```python
class Shift:
    def __init__(self):
        self.on = {"Alice","Ben"}
        self.version = 1

    def snapshot(self):
        return self.version, frozenset(self.on)

    def leave(self, name, view, guarded):
        version, on = view
        if name not in on or len(on) <= 1:
            return "denied"
        if guarded and version != self.version:
            return "retry"
        self.on.remove(name)
        self.version += 1
        return "accepted"

for guard in (False, True):
    shift = Shift()
    a, b = shift.snapshot(), shift.snapshot()
    first = shift.leave("Alice", a, guard)
    second = shift.leave("Ben", b, guard)
    print(first, second, sorted(shift.on))
    if second == "retry":
        print(shift.leave("Ben", shift.snapshot(), guard))
    assert bool(shift.on) == guard
```

```text
accepted accepted []
accepted retry ['Ben']
denied
```

## Reading the result

A frozen set keeps each reader's old view stable. The unguarded path deliberately produces the anomaly. In the repaired model the version check and write are one indivisible step because calls execute serially in the fixture. Real code must perform the conditional update and roster mutation inside the same transaction, ensuring only one writer wins a given version.

Copying a shift of n assignments costs O(n) time and space. A maintained count can reduce read work but requires its own consistency protection. Index the shift key and measure retries, lock waits and starvation. Use bounded retries with backoff and an operation ID to distinguish an already committed leave from a new request. Keep irreversible notifications outside a retried transaction.

## Interview questions

### Why is this different from a lost update?

A lost update typically overwrites another change to the same data. Here both distinct changes remain present. Their combination violates a rule spanning the two records.

### Would locking just the departing supervisor solve it?

Alice and Ben can each lock a different row and still rely on the old count. Coordinate on the shared shift, the relevant predicate or a serializable transaction.

### Why retry the whole decision after an abort?

The original permission depended on a roster that may no longer exist. Repeating only the final update bypasses the check that the retry was meant to refresh.

## Revision

Find the predicate behind the business rule. Construct a conflicting schedule and enforce one shared decision point or an equivalent serializable history.
