{"id": "hld-vector", "p": "system", "g": "Distributed systems", "title": "Vector clocks", "level": "Advanced", "tags": ["Find conflicting revisions without trusting wall time", "Distributed systems"], "prerequisites": "Lamport clocks, componentwise ordering and offline edits", "related": ["hld-lamport", "hld-consistency"], "sources": {"Amazon · Dynamo": "https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf", "Preguiça · Conflict-free Replicated Data Types": "https://arxiv.org/abs/1805.06358", "Lamport · Time, Clocks, and the Ordering of Events": "https://lamport.azurewebsites.net/pubs/time-clocks.pdf"}, "date": "2027-01-01"}

## Find conflicting revisions without trusting wall time

Two devices open the same project title. A tablet edits it on a train while a laptop edits it in the library. Both saves are legitimate. A server receiving the tablet second cannot infer that the tablet author saw the laptop edit. Overwriting based on arrival time silently discards information needed to resolve the conflict.

A version vector stores the highest update counter represented for each writer. It applies vector-clock reasoning to object revisions. A component of zero means no known updates from that writer. Compare vectors component by component. If every component of A is at most its counterpart in B and at least one is smaller, B dominates A. Neither dominates when each has knowledge the other lacks.

```dot
"Base title" -> "Tablet edit"
"Base title" -> "Laptop edit"
"Tablet edit" -> "Last arrival wins"
"Laptop edit" -> "Last arrival wins"
"Last arrival wins" -> "One title lost"
```

## Preserve the context of the actual read

`GET /projects/P` returns the visible versions and an opaque context for each. `PUT /projects/P/title` sends the new text with the context the editor actually saw. A trusted writer increments its own component using a durable, unique writer identity. The server stores `version(project,context,text)` and retains all incomparable live versions. Replacing a client's context with the latest server state would falsely claim the user saw concurrent changes.

Resolving a conflict requires selecting or composing a value. Merge contexts by taking the maximum of each component, then increment the resolving writer. A componentwise maximum records knowledge. It cannot choose the correct English title. For an operation such as adding independent tags, an automatic merge may be appropriate.

```dot
"Base 1,0" -> "Tablet 2,0"
"Base 1,0" -> "Laptop 1,1"
"Tablet 2,0" -> "Review both"
"Laptop 1,1" -> "Review both"
"Review both" -> "Resolved 3,1"
```

## Worked example

From base (1,0), the two devices create (2,0) and (1,1). Comparing only sums gives a tie. A second independent tablet edit (3,0) has a larger sum yet remains concurrent with (1,1). The code checks this case too.

With 12 active writer IDs, an eight-byte identity and eight-byte counter per writer occupy about 192 bytes per version. At 4,000 saves/s peak that is 768 KB/s of context. Ten million retained versions need 1.92 GB of raw context. Unbounded device churn makes this a design constraint.

## Implementation

Save as `hld-vector.py` and run `python hld-vector.py` with Python 3.11 or newer.

```python
def relation(a, b):
    keys = a.keys() | b.keys()
    smaller = any(a.get(k, 0) < b.get(k, 0) for k in keys)
    larger = any(a.get(k, 0) > b.get(k, 0) for k in keys)
    if smaller and larger:
        return "concurrent"
    return "older" if smaller else "newer" if larger else "same"

def write(writer, *contexts):
    merged = {}
    for context in contexts:
        for k, n in context.items():
            merged[k] = max(merged.get(k, 0), n)
    merged[writer] = merged.get(writer, 0) + 1
    return merged

base = write("T")
tablet = write("T", base)
laptop = write("L", base)
print(tablet, laptop, relation(tablet, laptop))
assert relation(write("T", tablet), laptop) == "concurrent"
# Resolve the original two branches in a separate history.
resolved = write("T", tablet, laptop)
assert relation(tablet, resolved) == relation(laptop, resolved) == "older"
assert relation(resolved, resolved.copy()) == "same"
print("merged", resolved)
```

```text
{'T': 2} {'T': 1, 'L': 1} concurrent
merged {'T': 3, 'L': 1}
```

## Reading the result

The tablet wins one component and loses another. The resolved context dominates both original branches, so a retry of the laptop version can be ignored. Each comparison takes expected linear time in represented identities. Comparing a candidate against s siblings with d writers costs O(sd). A writer must serialize its own increments. Cloned identities producing different values with the same vector break the model.

Authenticate writers and bind context tokens to the project. Track sibling counts, context size and time to resolution. Retiring components safely requires evidence about stale replicas. Arbitrary pruning can manufacture false concurrency or hide real changes. For online editing requiring one agreed order, a single conditional writer simplifies conflict handling.

## Interview questions

### Why is a scalar revision inadequate for these offline saves?

Both devices can increment the same starting number independently. A scalar cannot represent which writer's updates a revision includes.

### What does equal context with different content suggest?

The system may have reused a writer counter, accepted a forged context or computed values nondeterministically. Preserve both for investigation instead of assuming a retry.

### When is a merge safe without user intervention?

The value type must define semantics for concurrent operations. An additive counter with independent components has such a rule. Competing title replacements often require a person to choose.

## Revision

Compare every component. Keep concurrent versions, resolve the value deliberately and advance a context covering all versions actually reviewed.
