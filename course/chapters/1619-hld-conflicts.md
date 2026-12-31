{"id": "hld-conflicts", "p": "system", "g": "Distributed systems", "title": "Conflict resolution", "level": "Advanced", "tags": ["Preserve an offline addition during a concurrent removal", "Distributed systems"], "prerequisites": "Version vectors, set operations and eventual convergence", "related": ["hld-vector", "hld-gossip"], "sources": {"Preguiça · Conflict-free Replicated Data Types": "https://arxiv.org/abs/1805.06358", "Amazon · Dynamo": "https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf"}, "date": "2027-01-01"}

## Preserve an offline addition during a concurrent removal

A student marks a textbook as saved on a phone. A laptop synchronizes that change, then goes offline and removes it. Meanwhile the phone explicitly saves the same textbook again. Should the second addition survive? No network protocol can answer that product question. Choose a rule before choosing a merge algorithm.

This design uses an observed-remove set with add-wins behavior for concurrent additions. Every addition gets a unique tag. A removal records the tags for that item visible to the removing device. A concurrent addition has a different tag that the remover could not have observed. Merging replicas combines the known additions and removed tags. The item remains present when at least one of its tags survives.

```dot
"Saved book" -> "Laptop removes"
"Saved book" -> "Phone adds again"
"Laptop removes" -> "Overwrite whole list"
"Phone adds again" -> "Overwrite whole list"
"Overwrite whole list" -> "Arrival order decides"
```

## Make repeated and reordered synchronization safe

Persist `add(book,writer,counter)` and `removed(writer,counter)` within a private library. The writer identity and durable counter must never be reused for another operation. A retry of the same intention reuses its tag. `POST /libraries/L/sync` authenticates membership and exchanges state or equivalent deltas. `GET /libraries/L/saved` returns only items with an addition that is absent from the removed set.

Union is associative, so grouping merges differently has no effect. It is commutative, so arrival order is irrelevant. It is idempotent, so duplicate messages add nothing. These properties make the state converge once every relevant change has reached every replica. They cannot guarantee a globally exclusive reservation. An access revocation also deserves a deliberately different policy from a reading preference.

```dot
"Known tag P1" -> "Laptop removes P1"
"Known tag P1" -> "Phone adds P2"
"Laptop removes P1" -> "Union both histories"
"Phone adds P2" -> "Union both histories"
"Union both histories" -> "P2 remains visible"
```

## Worked example

An initial tag P1 exists on both devices. Laptop removal marks P1. Phone addition creates P2. At merge, the two additions and one removal leave P2 visible. Removing again after synchronization marks both tags. An old replica sending P1 again must not resurrect the book.

At 3,000 operations/s peak and 120 bytes per delta, one outbound stream uses 360 KB/s. At 200 new additions/s on average, 30 days accumulate 518.4 million tags. At 32 bytes each that is about 16.6 GB before removal markers, indexes and replicas. Metadata management is part of the design.

## Implementation

Save as `hld-conflicts.py` and run `python hld-conflicts.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass
from itertools import permutations

@dataclass(frozen=True)
class Saved:
    adds: frozenset = frozenset()
    removed: frozenset = frozenset()

    def add(self, book, tag):
        return Saved(self.adds | {(book, tag)}, self.removed)

    def discard(self, book):
        observed = {t for b, t in self.adds if b == book}
        return Saved(self.adds, self.removed | observed)

    def merge(self, other):
        return Saved(self.adds | other.adds, self.removed | other.removed)

    def visible(self):
        return sorted({b for b, t in self.adds if t not in self.removed})

base = Saved().add("OS", ("phone", 1))
laptop = base.discard("OS")
phone = base.add("OS", ("phone", 2))
other = base.add("DB", ("tablet", 1))
states = {a.merge(b).merge(c) for a, b, c in permutations([laptop, phone, other])}
assert len(states) == 1
merged = states.pop()
assert merged.merge(merged) == merged == laptop.merge(phone.merge(other))
print(merged.visible())
final = merged.discard("OS").merge(phone)
assert final.visible() == ["DB"]
print(final.visible())
```

```text
['DB', 'OS']
['DB']
```

## Reading the result

All six delivery orders yield the same full state. The second removal covers P2 and the later stale phone state cannot restore it. A full merge and visibility scan each cost expected linear work in stored tags, with additional sorting for display. A per-book index reduces removal work. Immutable copies simplify this exercise while production stores can exchange only missing changes.

Observe removal-marker growth, age of offline devices and synchronization volume. Discarding old tombstones just because they are old can revive removed items. Use causal stability evidence or require retired devices to rejoin from a fresh snapshot. Enforce library authorization independently of merge logic. For conflicting paragraphs a manual review interface may preserve intent better than automatic selection.

## Interview questions

### Why give two additions of one book different tags?

A removal should affect precisely the additions the remover knew. A shared permanent book tag would hide a genuinely new concurrent addition.

### Does deterministic last-writer-wins also converge?

With a total tie-break rule and the same updates it can converge, but it loses one concurrent value and can let clock skew decide the outcome.

### When would add-wins be a poor fit?

Reinstating access after an administrator removes it can violate policy. Use an authoritative permission check or a carefully specified revocation rule for that domain.

## Revision

Choose conflict semantics explicitly. Tag independent additions, remove observed tags and prove that duplicates, reordering and stale replicas preserve the intended result.
