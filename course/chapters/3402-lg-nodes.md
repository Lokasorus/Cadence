{"id": "lg-nodes", "p": "ai", "g": "Agentic AI", "title": "Nodes", "level": "Intermediate", "tags": ["Write a node that returns a small, testable update", "LangGraph"], "prerequisites": "Functions, mappings and LangGraph state", "related": ["lg-state", "tool-execution", "agent-workflows"], "sources": {"LangGraph · Graph API": "https://docs.langchain.com/oss/python/langgraph/graph-api", "LangGraph · Testing": "https://docs.langchain.com/oss/python/langgraph/test", "LangGraph · Build checklist for the Graph API": "https://docs.langchain.com/oss/python/langgraph/use-graph-api"}, "date": "2027-01-01", "module": "LangGraph"}

## Write a node that returns a small, testable update

A study planner estimates how much reading fits into a short break. One step needs to read a page count and a reading rate, compute a duration and indicate whether it fits. In LangGraph a node can be an ordinary Python callable that receives state and returns an update. The node can be tested on its own before it is connected to a graph.

A node boundary is especially valuable around expensive or fallible work. A model call, a search and a validation step have different failure modes. Separating them can make retries and diagnostics more precise. Splitting every arithmetic expression into its own graph node, however, generates scheduling and checkpoint overhead without much benefit.

## Define the input and output responsibility

A node should read only the fields its job requires. Return changed values instead of mutating the supplied mapping. In particular, appending to a nested list in place may affect callers or sibling operations that share a reference. Build new values explicitly. A node with an external effect also needs a policy for repeated execution.

A deterministic node can be a single function. The exercise uses a factory that binds a reading rate when the graph is built. This keeps a trusted configuration choice outside the caller's data. A runtime context is another option when the configuration varies per request.

```dot
"Validated reading rate" -> "Create estimator"
"Pages and break length" -> "Estimate node"
"Create estimator" -> "Estimate node"
"Estimate node" -> "Duration update"
"Duration update" -> "Decision node"
"Decision node" -> "Fit result"
```

## Worked example

Build a duration estimator for a rate of three pages per minute. A seven-page reading needs three whole minutes. A second node compares that estimate with a break. Test the estimator directly for zero pages, an exact division and a partial minute. Then run the same functions as graph nodes.

## Implementation

Install the required packages in a virtual environment with `python -m pip install langgraph==1.3.6`.

Save as `lg-nodes.py` and run `python lg-nodes.py` with Python 3.11 or newer.

```python
# dependency langgraph==1.3.6
from typing import TypedDict
from langgraph.graph import START, END, StateGraph

class Reading(TypedDict, total=False):
    pages: int
    available: int
    duration: int
    fits: bool

def estimator(rate):
    if type(rate) is not int or rate < 1:
        raise ValueError("rate must be positive")
    def estimate(state: Reading):
        pages = state["pages"]
        if type(pages) is not int or pages < 0:
            raise ValueError("invalid page count")
        return {"duration": (pages + rate - 1) // rate}
    return estimate

def decide(state: Reading):
    return {"fits": state["duration"] <= state["available"]}

estimate = estimator(3)
assert estimate({"pages": 0}) == {"duration": 0}
assert estimate({"pages": 6}) == {"duration": 2}
assert estimate({"pages": 7}) == {"duration": 3}

builder = StateGraph(Reading)
builder.add_node("estimate", estimate)
builder.add_node("decide", decide)
builder.add_edge(START, "estimate")
builder.add_edge("estimate", "decide")
builder.add_edge("decide", END)
app = builder.compile()

for budget in [2, 3]:
    request = {"pages": 7, "available": budget}
    outcome = app.invoke(request)
    print(outcome["duration"], outcome["fits"])
    assert "duration" not in request
try:
    estimate({"pages": -1})
except ValueError as error:
    print(error)
```

```text
3 False
3 True
invalid page count
```

## Reading the result

The integer formula rounds a nonnegative page count up to whole minutes. Six pages take two minutes, while one extra page requires a third. The estimator has no knowledge of the break length. That separation lets it be reused for another planner that needs duration alone. The decision step changes only the fit field.

The graph invocation checks the wiring. The direct tests isolate the arithmetic. A missing edge or an incorrect key name could break the graph even if the arithmetic tests passed. Both levels of verification are useful, especially when a node later becomes a model or service adapter.

## Choose node granularity

The calculation has constant arithmetic work for ordinary page counts. Graph overhead is likely to dominate such a small computation. Group related deterministic transformations when they share a failure boundary. Use separate nodes when the steps need distinct timeouts, checkpoints, human review or independently visible outcomes.

## Interview questions

### Can a node be asynchronous?

Yes. Use an asynchronous callable for suitable I/O and run the graph through its asynchronous interface. A blocking library inside an async function still needs separate handling.

### Why inject the reading rate instead of storing it in every request?

An application-owned configuration can remain fixed for a graph instance. The factory makes it easy to test several rates without changing the input contract.

### What if the estimate node is run twice?

The same inputs yield the same duration and no external changes. A node that writes a record needs a separate idempotency or reconciliation strategy.

## Revision

Treat each node as a focused transformation or controlled effect. Return partial updates and test both the callable and its place in the graph.
