{"id": "hld-quorum", "p": "system", "g": "Distributed systems", "title": "Quorum", "level": "Advanced", "tags": ["Calculate what overlapping reads and writes really prove", "Distributed systems"], "prerequisites": "Replica placement, consistency levels and majority sets", "related": ["hld-consensus", "hld-db-replication", "hld-consistency"], "sources": {"Amazon · Dynamo": "https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf", "Google SRE · Managing Critical State": "https://sre.google/sre-book/managing-critical-state/"}, "date": "2027-01-01"}

## Calculate what overlapping reads and writes really prove

A replicated course catalog stores a closing date on five designated nodes. The editor sees success after three replicas persist it. A student reads two fast replicas and sees the old date. Both operations satisfied their local response policies. The system needs a relationship between the sets of participants if a later read must discover a completed update.

Let N be the size of a fixed replica set, W the number of distinct durable acknowledgements required for a successful write and R the number of distinct responses collected for a successful read. When R + W exceeds N, the two sets share at least R + W minus N members. Otherwise disjoint responses are possible. This is a statement about sets. Interpreting the values returned by those sets requires an explicit protocol.

```dot
"Write version 8" -> "A B C persist"
"Read two" -> "D E respond"
"D E respond" -> "Version 7"
```

## State the assumptions behind a freshness claim

Assume one writer with increasing versions, stable replica membership, durable acknowledgements and replicas that retain the greatest version. Once `PUT /courses/C/date` returns after collecting W replies, a subsequent `GET /courses/C/date` waits for R responses and compares `record(course,version,date)`. If no later write is in flight, choosing the greatest observed version recovers the completed write under these assumptions. An asynchronous repair can bring older responders up to date.

A read from only the fastest responder may return a stale value even when the client also requests two more in the background. A sloppy quorum can substitute temporary nodes outside the designated set. Membership transitions, stale snapshots and incomplete writes all need separate reasoning. Requiring two write sets to intersect does not specify how concurrent writers choose versions or resolve conflicts.

```dot
"Write set A B C" -> "C has version 8"
"Read set C D E" -> "C has version 8"
"Read set C D E" -> "D E have 7"
"C has version 8" -> "Choose maximum"
"D E have 7" -> "Choose maximum"
```

## Worked example

For N = 5 and W = 3, R = 2 can miss the update. Raising R to 3 guarantees one intersection. Each operation can then tolerate two inaccessible voters if the other three respond. At a hypothetical peak of 10,000 reads/s returning three 2 KB bodies the coordinator receives 60 MB/s. Sending digests from two responders can reduce this when values agree. Five full copies of 20 million 2 KB records require 200 GB before indexes.

The checker enumerates every write set and read set for this small topology. A second scenario demonstrates how an incomplete write can create a new-then-old observation despite majority reads.

## Implementation

Save as `hld-quorum.py` and run `python hld-quorum.py` with Python 3.11 or newer.

```python
from itertools import combinations

members = "ABCDE"

def groups(count):
    return [set(group) for group in combinations(members, count)]

def misses(r, w):
    return [(sorted(x), sorted(y)) for x in groups(w)
            for y in groups(r) if x.isdisjoint(y)]

print("disjoint pairs", len(misses(2, 3)), len(misses(3, 3)))
assert len(misses(2, 3)) == 10 and not misses(3, 3)
copies = dict.fromkeys(members, 7)
for node in "ABC":
    copies[node] = 8

def read(group):
    assert len(set(group)) >= 3
    return max(copies[node] for node in group)

assert all(read(g) == 8 for g in groups(3))
copies["A"] = 9
first, second = read("ADE"), read("BCD")
print("partial write", first, second)
assert (first, second) == (9, 8)
```

```text
disjoint pairs 10 0
partial write 9 8
```

## Reading the result

The first check finds ten ways a two-node read can miss a three-node write. After version 8 reaches A, B and C every majority discovers it. Version 9 reaches only A before the writer stalls. The first reader exposes it and the next one misses it. A single maximum read without a write-back phase can therefore violate a monotonic observation requirement.

The exhaustive test grows combinatorially. The ordinary maximum selection takes O(R) time. Some atomic register protocols write back the winning version to a quorum before returning. Other designs route through a consensus leader. Monitor quorum timeouts, disagreement and repair volume, authenticate replica responses and prevent a single host from impersonating multiple voters.

## Interview questions

### Why is R + W equal to N insufficient?

The read set can consist of exactly the complement of the write set. At least one additional membership is required to force overlap.

### What changes when W equals N?

A read from one designated replica intersects every completed write. A single inaccessible replica can now block successful writes.

### Can a successful acknowledgement from a replacement node count automatically?

The original argument assumes the same universe for both operations. A substitute changes that universe. Specify how it is included in later reads or how ownership transfers before relying on intersection.

## Revision

Identify the replica universe and count distinct responses. Prove overlap, then independently verify version selection, partial-write behavior and membership changes.
