{"id": "hld-base", "p": "system", "g": "Databases", "title": "BASE", "level": "Intermediate", "tags": ["Define how a delayed reading list converges", "Databases"], "prerequisites": "Replication, event identities and eventual consistency", "related": ["hld-acid", "hld-distributed"], "sources": {"Consistency level choices - Azure Cosmos DB | Microsoft Learn": "https://learn.microsoft.com/en-us/azure/cosmos-db/consistency-levels", "DeCandia et al. · Dynamo": "https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf", "CAP Twelve Years Later: How the \"Rules\" Have Changed - InfoQ": "https://www.infoq.com/articles/cap-twelve-years-later-how-the-rules-have-changed/"}, "date": "2026-12-31"}

## Define how a delayed reading list converges

A student saves three public articles on a phone during a train journey. A tablet connected to another region initially shows only two. For a personal list of saved articles, accepting a local save and synchronizing later may be preferable to blocking the user. The system still owes a precise explanation of what happens when disconnected replicas meet again.

BASE stands for basically available, soft state and eventual consistency. It is a design description with several possible implementations. Basic availability means selected operations can keep serving useful responses during some failures. Soft state can change as background work arrives even without a new local command. Eventual consistency means replicas converge after updates stop, provided the required communication and repair eventually occur. There is no numerical freshness bound in that statement.

```dot
"Phone saves A" -> "Replica East: A"
"Tablet saves B" -> "Replica West: B"
"Replica East: A" -> "Overwrite with B"
"Replica West: B" -> "Overwrite with B"
```

## Pick a merge rule that preserves the product meaning

Scope this first version to adding article IDs. `PUT /saved/{article}` derives the owner from the session and records a membership. `GET /saved` returns the local set and indicates whether synchronization is pending. Store `saved(owner,article)` with a unique pair. Each replica merges the union of its local and incoming sets. Replaying one addition, changing delivery order and grouping batches differently all lead to the same union.

This is a grow-only set. It is useful precisely because it cannot forget an accepted addition. Removing a bookmark requires a different contract. Deleting a local entry alone allows another copy to reintroduce it. Define whether a concurrent re-add wins and retain enough information to distinguish an old addition from a new one.

```dot
"East: A and C" -> "Union"
"West: B and C" -> "Union"
"Union" -> "East: A B C"
"Union" -> "West: A B C"
```

## Worked example

East accepts A and C. West accepts B and C. Duplicate deliveries of C must still produce one membership. After merging, the same set appears on both devices. A replay from an old replica must not erase later additions. The program enumerates every ordering of a small batch containing a duplicate and demonstrates why a naive local deletion resurfaces.

Assume one million users with 80 saved articles and 60 bytes per membership. Each full replica needs 4.8 GB before indexing. At a peak of 2,000 additions/s with 100-byte change records, a replica stream carries 200 KB/s. After ten minutes offline that stream has about 120 MB to reconcile. Full-state exchange is easy to reason about but inefficient for large sets.

## Implementation

Save as `hld-base.py` and run `python hld-base.py` with Python 3.11 or newer.

```python
from itertools import permutations

east = {"A", "C"}
west = {"B", "C"}
a, b = east | west, west | east
print(sorted(a), sorted(b))
assert a == b == {"A","B","C"}

changes = ["A","B","C","C"]
checked = 0
for sequence in permutations(changes):
    replica = set()
    for item in sequence:
        replica |= {item}
    assert replica == a
    checked += 1
print("delivery permutations", checked)

local = a.copy()
local.remove("A")
print("after naive delete and sync", sorted(local | b))
assert (a | b) | east == a | (b | east)
assert a | a == a
```

```text
['A', 'B', 'C'] ['A', 'B', 'C']
delivery permutations 24
after naive delete and sync ['A', 'B', 'C']
```

## Reading the result

The three union laws are commutativity, associativity and idempotence. They allow delivery reordering, regrouping and repetition. The 24 permutations treat the two C positions as separate deliveries. This exercises a tiny example. Listing permutations is factorial in batch size and belongs only in a small test. The production merge of two hash sets takes expected time proportional to their combined sizes.

Replicate incremental additions and use periodic reconciliation to detect missed updates. Keep pending operations durable and visible to the owner. Protect replica transfers, verify tenant scope and monitor oldest pending addition, repair lag and failed merges. If a user must immediately lose access to a private article, check authorization through an authoritative path. A stale bookmark must never grant access.

## Interview questions

### Does eventual consistency imply that every read can be arbitrarily old forever?

Convergence assumes updates stop and required repair work eventually succeeds. Permanent isolation breaks that assumption. Under continuous writes a separate freshness target is needed.

### Can a service use both ACID and BASE ideas?

A local transaction can atomically record an addition and an outbox item. Remote views can then converge asynchronously. The guarantees apply at different boundaries.

### How might you support removal safely?

Assign unique tags to additions and record which tags a remove operation observed. Merge additions and removals using stable identities. Define how concurrent additions behave and avoid discarding deletion information until older replicas can no longer resurrect it.

## Revision

Name the operations allowed during disconnection and the exact merge rule. Test ordering, duplicates, repair and deletion before promising convergence.
