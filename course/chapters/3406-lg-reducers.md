{"id": "lg-reducers", "p": "ai", "g": "Agentic AI", "title": "Reducers", "level": "Advanced", "tags": ["Merge simultaneous node updates with an explicit reducer", "LangGraph"], "prerequisites": "State keys, parallel branches and immutable updates", "related": ["lg-edges", "mem-state", "pattern-parallel"], "sources": {"LangGraph · Graph API": "https://docs.langchain.com/oss/python/langgraph/graph-api", "LangGraph · Concurrent state updates": "https://docs.langchain.com/oss/python/langgraph/errors/INVALID_CONCURRENT_GRAPH_UPDATE", "LangGraph · Build checklist for the Graph API": "https://docs.langchain.com/oss/python/langgraph/use-graph-api"}, "date": "2027-01-01", "module": "LangGraph"}

## Merge simultaneous node updates with an explicit reducer

Two reviewers inspect a lesson. One reports a missing reference and the other reports a missing worked example. Each returns an update to the same findings field. A graph that expects a single value for that key cannot safely decide which review to keep when both updates arrive in the same superstep.

LangGraph lets a state key declare a reducer using Python's Annotated type. The reducer receives the accumulated value and an incoming update. It returns the value that should be retained. The right operation depends on what the field means. Appending works for an ordered trace, while a set of outstanding issues usually needs deduplication.

## Choose algebra that matches the data

If worker completion order is irrelevant, a commutative merge gives the same result when the operands are swapped. Associativity makes different groupings equivalent. Idempotence makes a repeated update harmless. Set union has all three properties. Plain list concatenation preserves duplicates and depends on order.

A set of strings cannot represent every issue lifecycle. An issue that was once reported and later fixed must eventually leave the outstanding set. A grow-only union cannot retract it. Use a fresh state per review revision or store explicit status events ordered by issue revision.

```dot
"Lesson revision" -> "Source reviewer"
"Lesson revision" -> "Example reviewer"
"Source reviewer" -> "Union of issue IDs"
"Example reviewer" -> "Union of issue IDs"
"Union of issue IDs" -> "Sorted review report"
```

## Worked example

Define a reducer that merges lists as sets and sorts the unique issue identifiers. Both workers report the shared identifier `needs-review` when their own requirement fails. The output should contain a single copy. A complete card should produce an empty issue list on a fresh invocation.

## Implementation

Install the required packages in a virtual environment with `python -m pip install langgraph==1.3.6`.

Save as `lg-reducers.py` and run `python lg-reducers.py` with Python 3.11 or newer.

```python
# dependency langgraph==1.3.6
from typing import Annotated, TypedDict
from langgraph.graph import START, END, StateGraph

def merge(old: list[str], update: list[str]) -> list[str]:
    return sorted(set(old) | set(update))

class Review(TypedDict, total=False):
    source: str
    example: str
    issues: Annotated[list[str], merge]
    summary: str

def inspect_source(state):
    missing = [] if state.get("source") else ["needs-review", "source"]
    return {"issues": missing}

def inspect_example(state):
    missing = [] if state.get("example") else ["needs-review", "example"]
    return {"issues": missing}

def summarize(state):
    return {"summary": ", ".join(state["issues"]) or "Ready"}

builder = StateGraph(Review)
builder.add_node("source_check", inspect_source)
builder.add_node("example_check", inspect_example)
builder.add_node("summary_step", summarize)
builder.add_edge(START, "source_check")
builder.add_edge(START, "example_check")
builder.add_edge(["source_check", "example_check"], "summary_step")
builder.add_edge("summary_step", END)
app = builder.compile()

for row in [{"source": ""}, {"source": "p1"}, {"source": "p1", "example": "Queue"}]:
    print(app.invoke(row)["summary"])

a, b, c = ["source"], ["example"], ["source", "needs-review"]
assert merge(a, b) == merge(b, a)
assert merge(merge(a, b), c) == merge(a, merge(b, c))
assert merge(a, a) == a
```

```text
example, needs-review, source
example, needs-review
Ready
```

## Reading the result

The two reviewers write to the same key without replacing each other. Their shared issue appears once and the sorted result is deterministic. Supplying a source leaves only the example and shared review issues. A complete card yields Ready. The graph has no checkpointer here, so each invocation starts with a fresh review context.

The reducer is pure and never mutates either argument. The sorting step canonicalizes the representation. For K unique identifiers, sorting can cost O(K log K) on every merge. For larger fan-outs, consider a representation that keeps an efficient union and sorts only when rendering. Ensure the chosen representation also works with checkpoint serialization.

## Inspect a reducer before deployment

Test empty updates, duplicate deliveries and multiple arrival orders. If a later node is supposed to replace a collection, verify how the configured reducer treats that update. Supplying an empty list to this union leaves existing issues intact. A new review revision needs an explicit lifecycle boundary.

## Interview questions

### Why might a graph reject two updates to an ordinary key?

The default single-value channel has no unambiguous rule for accepting competing updates in the same step. An explicit reducer defines how they combine.

### Is list append always wrong for parallel messages?

It can be appropriate when every message matters. If chronological order matters, include ordering metadata and sort or reconcile deliberately.

### Why sort the merged issue list?

A stable representation keeps outputs and tests independent of branch completion order. The underlying semantic operation remains union.

## Revision

Define one merge rule per shared state key. Test its algebra and its lifecycle, especially whether duplicate updates, reordering and removal behave as intended.
