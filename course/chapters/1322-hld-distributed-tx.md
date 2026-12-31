{"id": "hld-distributed-tx", "p": "system", "g": "Databases", "title": "Distributed transactions", "level": "Advanced", "tags": ["Decide whether an operation actually needs multiple commit authorities", "Databases"], "prerequisites": "Local ACID transactions and shard ownership", "related": ["hld-acid", "hld-shard", "hld-isolation"], "sources": {"Transactions overview  |  Spanner  |  Google Cloud Documentation": "https://cloud.google.com/spanner/docs/transactions", "PostgreSQL: Documentation: 19: 67.4. Two-Phase Transactions": "https://www.postgresql.org/docs/current/two-phase.html", "PostgreSQL: Documentation: 19: 3.4. Transactions": "https://www.postgresql.org/docs/current/tutorial-transactions.html"}, "date": "2026-12-31"}

## Decide whether an operation actually needs multiple commit authorities

A student swaps one elective for another. The registrar promises that either the student remains enrolled in the original class or the swap commits completely. If the old class and new class live on different database shards, committing a departure on one shard before obtaining the new seat creates a dangerous intermediate outcome. Reversing the order can leave two reservations. Retrying after a crash cannot guarantee that an old seat is still recoverable.

A distributed transaction coordinates one logical decision across participants that have independent failure or commit boundaries. Atomic commitment addresses whether all participants agree to commit or abort. Isolation governs which other concurrent changes can be observed. A protocol that coordinates the final decision still needs suitable concurrency control to prevent oversubscription or inconsistent reads.

```dot
"Swap request" -> "Commit departure on A"
"Commit departure on A" -> "Connection fails"
"Connection fails" -> "No seat on B"
```

## Check the data placement first

Consider `POST /swaps` with a stable operation ID and desired old and new class IDs. The authenticated student must own the old registration. The service stores `roster(class,student)`, `section(class,remaining)` and `swap(id,student,old,new,outcome)`. `GET /swaps/{id}` exposes the durable outcome to the owner. Validate both classes and seat limits in the same consistent decision.

If the product only permits swaps within one elective group, assign each group to one database owner. The entire write set can participate in one local transaction. If cross-group transfers are essential, evaluate a storage system with supported multi-partition transactions, or a coordinated protocol with recovery. If temporary holds are acceptable, redesign the product around reservations and compensation. That changes the promise and should be explicit.

```dot
"Identify old and new class" -> "Lookup group owners"
"Lookup group owners" -> "One owner" [label="same"]
"Lookup group owners" -> "Multiple owners" [label="different"]
"One owner" -> "Local atomic swap"
"Multiple owners" -> "Coordinated transaction"
```

## Worked example

Suppose nine of ten requests swap classes in the same group. A placement by class ID can scatter all ten. A placement by group can localize nine. At 500 swaps/s, the remaining 10% still means 50 coordinated operations/s. Two 600-byte participant requests each mean 60 KB/s of outbound request payload before responses and additional phases. A 200-byte receipt for one million swaps needs about 200 MB before indexing.

The program estimates participant sets for a fixed workload, then injects a failure into a deliberately split write and a co-located implementation. The latter stages a new state and only publishes after validation. It illustrates why moving the boundary helps. It is not a distributed transaction manager.

## Implementation

Save as `hld-distributed-tx.py` and run `python hld-distributed-tx.py` with Python 3.11 or newer.

```python
from collections import Counter

groups = {1:"A", 2:"A", 3:"B", 4:"B"}
requests = [(1,2)]*5 + [(3,4)]*4 + [(2,3)]

def widths(owner):
    return Counter(len({owner[a], owner[b]}) for a,b in requests)

print("by class", sorted(widths({k:k for k in groups}).items()))
print("by group", sorted(widths(groups).items()))

def split(roster):
    roster[1].remove("sam")
    raise ConnectionError("second owner unreachable")

def local(roster, fail):
    staged = {k:set(v) for k,v in roster.items()}
    staged[1].remove("sam")
    if fail or len(staged[2]) >= 1:
        raise ValueError("no commit")
    staged[2].add("sam")
    return staged

original = {1:{"sam"}, 2:set()}
broken = {k:set(v) for k,v in original.items()}
try:
    split(broken)
except ConnectionError:
    print("split memberships", sum(map(len,broken.values())))
try:
    local(original, True)
except ValueError:
    assert original[1] == {"sam"} and not original[2]
final = local(original, False)
print("committed memberships", [len(final[k]) for k in (1,2)])
```

```text
by class [(2, 10)]
by group [(1, 9), (2, 1)]
split memberships 0
committed memberships [0, 1]
```

## Reading the result

The failure leaves no seat in the split case. The staged example preserves the original registration on rejection and moves it on success. Computing participant counts takes expected O(n) time for n requests with two class lookups each. Copying an entire roster costs O(m) in its size and is only an explanatory fixture. A database would normally coordinate the affected indexed records and transaction metadata.

Measure actual transaction width, lock duration, abort rate and unresolved outcomes. A large elective group can become a hot partition even when this model improves locality. If a participant loses the response after commit, use the operation ID to query status before restarting. Preserve membership and receipt data under a common recovery policy.

## Interview questions

### Why not just retry the second database call?

Its preconditions may have changed. Another student can take the last seat. Retrying delivery addresses communication, while atomicity concerns agreement on a single outcome.

### Does atomic commitment imply serializability?

All participants can agree to commit a transaction whose decision read an inconsistent snapshot. Isolation needs a separate protocol such as coordinated locking or serializable validation.

### How would you choose between co-location and distributed execution?

Measure the size and frequency of the actual read and write sets, the hottest group and the latency penalty of coordination. Preserve the product invariant before optimizing the most common path.

## Revision

Find every record that participates in the decision. Co-locate where practical and explicitly coordinate transactions that cross ownership boundaries.
