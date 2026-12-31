{"id": "hld-ring", "p": "system", "g": "Databases", "title": "Consistent hashing", "level": "Advanced", "tags": ["Predict exactly which cache keys move when a node joins", "Databases"], "prerequisites": "Shard ownership, sorted arrays and binary search", "related": ["hld-shard", "hld-db-replication"], "sources": {"DeCandia et al. · Dynamo": "https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf", "Building a Consistent Hashing Ring — Swift 2.39.0.dev171 documentation": "https://docs.openstack.org/swift/latest/ring_background.html"}, "date": "2026-12-31"}

## Predict exactly which cache keys move when a node joins

Three cache nodes split a catalog by assigning each key's hash modulo the node count. Adding a fourth node changes the divisor. Many entries now map to a different cache even though their previous host still exists. The resulting cold misses can overload the backing store at precisely the moment the team expected more capacity.

Consistent hashing assigns nodes and keys to a circular coordinate space. A key belongs to the first node token encountered clockwise, including an exact match. If there is no larger token, wrap to the smallest. Inserting a token takes over only the interval between its predecessor and itself. Existing intervals elsewhere keep their owner. This is a placement rule. It does not transfer data or establish agreement on which membership version is current.

```dot
"Key coordinates" -> "Remainder by 3"
"Key coordinates" -> "Remainder by 4"
"Remainder by 3" -> "Old mapping"
"Remainder by 4" -> "Many changed owners"
```

## Publish a stable token map

Use `ring(epoch,token,node)` with unique token positions and an ordered snapshot per client. `GET /catalog/{id}` checks the appropriate cache and loads from the primary store on a miss. An editor commits a new revision to the primary and invalidates obsolete copies. During membership changes evict or bound the lifetime of old copies so a stale router cannot resurrect outdated data. Keep private representations out of shared keys.

Each physical host can own multiple tokens, often called virtual nodes. More independently distributed intervals usually reduce placement variance and allow unequal weights. They also increase routing metadata and the number of ranges involved in repair. A single very popular key still maps to one primary interval. Replicating or splitting that hot workload is a separate decision.

```dot
"A at 10" -> "D joins at 30"
"D joins at 30" -> "B at 50"
"B at 50" -> "C at 90"
"C at 90" -> "A at 10" [label="wrap"]
"Keys 11 through 30" -> "D joins at 30"
```

## Worked example

Use integer coordinates zero to 99 so every assignment can be inspected. Tokens 10, 50 and 90 belong to A, B and C. Adding D at 30 takes keys greater than 10 and at most 30 from B. Keys 91 through 99 still wrap to A. Keys at token boundaries deserve explicit tests.

If ten million uniformly distributed 2 KB entries follow these proportions, around two million entries or 4 GB move. At 50 MB/s a controlled warmup needs about 80 seconds. A 20,000 request/s peak with uniform popularity would direct about 4,000 requests/s to D. Key popularity can invalidate the uniform request estimate even when the byte distribution looks balanced.

## Implementation

Save as `hld-ring.py` and run `python hld-ring.py` with Python 3.11 or newer.

```python
from bisect import bisect_left
from collections import Counter

class Ring:
    def __init__(self, assignments):
        entries = sorted(assignments)
        if not entries or len(set(t for t,_ in entries)) != len(entries):
            raise ValueError("invalid ring")
        self.tokens, self.nodes = zip(*entries)

    def owner(self, position):
        slot = bisect_left(self.tokens, position)
        return self.nodes[slot % len(self.nodes)]

entries = [(10,"A"),(50,"B"),(90,"C")]
before = Ring(entries)
after = Ring(entries + [(30,"D")])
positions = range(100)
moved = [k for k in positions if before.owner(k) != after.owner(k)]
print("moved", moved[0], moved[-1], len(moved))
print(sorted(Counter(after.owner(k) for k in positions).items()))
print("modulo changes", sum(k % 3 != k % 4 for k in positions))
assert moved == list(range(11,31))
assert after.owner(10) == after.owner(99) == "A"
assert all(before.owner(k) == "B" and after.owner(k) == "D" for k in moved)
```

```text
moved 11 30 20
[('A', 20), ('B', 20), ('C', 40), ('D', 20)]
modulo changes 73
```

## Reading the result

Only twenty coordinates change hands. The remainder rule changes many more in this particular set. The four resulting node counts are unequal because C still owns forty coordinates. Consistent placement alone does not require equal ranges. The input positions are precomputed toy coordinates so the program isolates routing. A production client needs a shared deterministic mapping from canonical keys to the ring.

For v tokens, sorting takes O(v log v), each lookup takes O(log v) and the snapshot uses O(v) space. Publish immutable epochs, watch per-host hit rates and throttle fills after changes. If the ring places authoritative data, use a durable migration and ownership protocol with replication across distinct physical failure domains.

## Interview questions

### Why use the first token at or above a position?

It defines a clear convention for interval ownership. A different convention can work if every router, repair tool and migration worker applies it consistently.

### Does assigning many tokens solve a hot key?

It spreads ranges and improves aggregate balance. All requests for one unsplit key still choose the same token. Replicate reads, cache locally or redesign the hot object.

### What if clients disagree on the ring during a rollout?

Cache clients may miss or serve stale versions. For durable writes the cost is higher because two owners can accept conflicting changes. Coordinate membership epochs, fence old owners and validate repairs before removing old data.

## Revision

Sort tokens, locate the clockwise successor and test the exact transferred interval. Placement, actual migration and consistency are separate responsibilities.
