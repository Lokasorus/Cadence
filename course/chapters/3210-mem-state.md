{"id": "mem-state", "p": "ai", "g": "Agentic AI", "title": "State management", "level": "Intermediate", "tags": ["Keep simultaneous state updates from losing one another", "Memory"], "prerequisites": "Immutable records, reducers and concurrent updates", "related": ["mem-working", "mem-history", "agent-architecture"], "sources": {"LangGraph · Graph API": "https://docs.langchain.com/oss/python/langgraph/graph-api", "Python · Shallow and deep copying": "https://docs.python.org/3/library/copy.html", "LangGraph · Persistence": "https://docs.langchain.com/oss/python/langgraph/persistence"}, "date": "2027-01-01", "module": "Memory"}

## Keep simultaneous state updates from losing one another

A planning worker reads the current study objective and records a completed exercise. A second worker reads the same snapshot and records a completed lesson. If each sends a complete replacement state, the second write may erase the first change. Both workers acted on a valid copy. The failure comes from how those copies were combined.

State management defines which facts exist, which component owns each field and what should happen when updates overlap. A reducer takes the old value and an update and returns the next value. Different fields need different reducers. Completed lesson IDs can often be combined by set union. Two different edits to the same goal require an explicit policy.

## Match the merge rule to the meaning

Set union is associative, commutative and idempotent. Grouping, order and duplicate delivery do not change the final set. This is useful for a grow-only collection of completions. It is a poor rule for a collection where completion can be undone. A reset would need its own ordered operation or an explicit revision.

For a replaceable objective, use an expected revision. If the input was based on an older state, return a conflict so the caller can inspect current evidence. A single revision for the entire record is easy to understand but may reject unrelated changes. Per-field revisions can reduce conflicts when fields are genuinely independent.

```dot
"Snapshot" -> "Worker A completion"
"Snapshot" -> "Worker B completion"
"Worker A completion" -> "Merge IDs by union"
"Worker B completion" -> "Merge IDs by union"
"Merge IDs by union" -> "Current state"
"Goal edit" -> "Check expected revision"
"Check expected revision" -> "Current state"
```

## Worked example

Two workers observe revision zero. Each supplies a different completed topic. Merge their updates in both orders and replay one. Attempt to change the objective using a stale revision, then retry after reading the current state. Check that the initial snapshot remains unchanged.

## Implementation

Save as `mem-state.py` and run `python mem-state.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass, replace

@dataclass(frozen=True)
class State:
    revision: int
    goal: str
    completed: frozenset

def add(state, updates):
    combined = state.completed | frozenset(updates)
    if combined == state.completed:
        return state
    return replace(state, completed=combined, revision=state.revision+1)

def change(state, expected, new_goal):
    if expected != state.revision:
        raise ValueError("refresh before editing")
    if not new_goal.strip():
        raise ValueError("empty goal")
    return replace(state, goal=new_goal.strip(), revision=state.revision+1)

start = State(0, "Review basics", frozenset())
left = add(add(start, ["trees"]), ["queues"])
right = add(add(start, ["queues"]), ["trees"])
assert left == right
assert add(left, ["queues"]) == left
print(left.revision, sorted(left.completed))
try:
    change(left, start.revision, "Review graphs")
except ValueError as error:
    print(error)
final = change(left, left.revision, "Review graphs")
print(final.revision, final.goal, sorted(final.completed))
assert start.revision == 0 and not start.completed
```

```text
2 ['queues', 'trees']
refresh before editing
3 Review graphs ['queues', 'trees']
```

## Reading the result

Both orders yield the same two completed topics. The duplicate leaves revision two unchanged. The initial snapshot still has no completions. An edit based on revision zero fails because the current state has advanced twice. After the caller inspects revision two, the accepted goal change produces revision three.

The completion values converge under union. The revision counter measures accepted changes and depends on batching. A single update containing both topics would produce the same set at revision one. Avoid treating equal revision numbers from different stores as proof of equal state. This program assumes a single serialized reducer.

## Make the storage write atomic

In a database, compare the expected revision and perform the update in the same transaction or conditional statement. Reading a revision, releasing the lock and writing later leaves a race. For large completion sets, storing individual membership rows under a unique key can be more efficient than copying a whole immutable set per update.

## Interview questions

### Why use a frozen set instead of a normal set inside a frozen record?

Freezing the outer record prevents field reassignment. A mutable nested set could still change in place and silently alter older snapshots.

### Can every field be merged with last-write-wins?

That rule can erase independent additions or choose the wrong winner under clock disagreement. Define conflicts based on what the field represents.

### How do you test a reducer used by parallel workers?

Replay updates in different orders, with duplicate deliveries and different batch sizes. Assert the intended value invariants and test the revision policy separately.

## Revision

Define a merge policy for each kind of state. Combine independent additions safely, detect incompatible edits and enforce the decision atomically in storage.
