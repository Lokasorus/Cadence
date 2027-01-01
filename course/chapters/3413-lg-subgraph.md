{"id": "lg-subgraph", "p": "ai", "g": "Agentic AI", "title": "Subgraphs", "level": "Advanced", "tags": ["Give a reusable child graph a narrow interface", "LangGraph"], "prerequisites": "Compiled graphs, typed state and input mapping", "related": ["lg-builder", "lg-state", "pattern-hierarchy"], "sources": {"LangGraph · Subgraphs": "https://docs.langchain.com/oss/python/langgraph/use-subgraphs", "LangGraph · Graph API": "https://docs.langchain.com/oss/python/langgraph/graph-api", "LangGraph · Testing": "https://docs.langchain.com/oss/python/langgraph/test"}, "date": "2027-01-01", "module": "LangGraph"}

## Give a reusable child graph a narrow interface

Two study workflows need the same calculation. The first plans revision sessions and the second prepares a weekly report. Both need reading time, but their state fields and output formats differ. A small compiled subgraph can implement the calculation once while each parent decides what to pass in and how to use the result.

A subgraph is a graph used as part of another graph. When parent and child share the relevant keys and update rules, a compiled child can be registered directly as a node. When their schemas differ, wrap the child invocation in a node that maps input and output fields explicitly.

## Define who owns each field

The parent owns the assignment name, page count and time allowance. The child owns the page rate and intermediate rounded duration. The parent needs only the duration. Passing a fresh input record prevents the child from depending on unrelated parent fields, and returning a narrow update prevents its internal keys from colliding with other stages.

A mapping boundary is also a useful place to convert units. A child that returns seconds and a parent that expects minutes can each be internally correct and still create a bad schedule. Encode the unit in the field names and test a case that requires rounding.

```dot
"Parent task" -> "Map pages to child"
"Map pages to child" -> "Child estimate seconds"
"Child estimate seconds" -> "Child add setup"
"Child add setup" -> "Convert to minutes"
"Convert to minutes" -> "Parent fit check"
```

## Worked example

A reading takes forty seconds per page plus thirty seconds of preparation. The child graph computes the total in seconds. The parent rounds up to whole minutes and compares with the available time. Verify that a private annotation remains in the parent and no internal timing key appears in its final state.

## Implementation

Install the required packages in a virtual environment with `python -m pip install langgraph==1.3.6`.

Save as `lg-subgraph.py` and run `python lg-subgraph.py` with Python 3.11 or newer.

```python
# dependency langgraph==1.3.6
from typing import TypedDict
from langgraph.graph import START, END, StateGraph

class Timing(TypedDict, total=False):
    count: int
    reading_seconds: int
    total_seconds: int

child = StateGraph(Timing)
child.add_node("measure", lambda s: {"reading_seconds": 40 * s["count"]})
child.add_node("setup", lambda s: {"total_seconds": s["reading_seconds"] + 30})
child.add_edge(START, "measure")
child.add_edge("measure", "setup")
child.add_edge("setup", END)
timer = child.compile()

class Task(TypedDict, total=False):
    pages: int
    available_minutes: int
    annotation: str
    needed_minutes: int
    fits: bool

def estimate(state):
    if type(state["pages"]) is not int or state["pages"] < 1:
        raise ValueError("positive pages required")
    result = timer.invoke({"count": state["pages"]})
    return {"needed_minutes": (result["total_seconds"] + 59) // 60}

def decide(state):
    return {"fits": state["needed_minutes"] <= state["available_minutes"]}

parent = StateGraph(Task)
parent.add_node("estimate", estimate)
parent.add_node("decide", decide)
parent.add_edge(START, "estimate")
parent.add_edge("estimate", "decide")
parent.add_edge("decide", END)
planner = parent.compile()

assert timer.invoke({"count": 4})["total_seconds"] == 190
for pages in [3, 4]:
    state = planner.invoke({"pages": pages, "available_minutes": 3,
                            "annotation": "local note"})
    print(pages, state["needed_minutes"], state["fits"])
    assert state["annotation"] == "local note"
    assert set(state).isdisjoint(Timing.__annotations__)
```

```text
3 3 True
4 4 False
```

## Reading the result

Three pages take 150 seconds including preparation. The parent schedules three minutes. Four pages take 190 seconds, requiring four whole minutes. Rounding down would mark a 190-second reading as feasible in a 180-second block. The isolated child assertion catches a timing error independently of the parent's rounding.

This example has no persistence. A stateful child needs an explicit decision about how long its memory should live and whether it should share the parent's persistence infrastructure. Keep independent calls from accidentally reusing previous tasks. Inspect the installed version's checkpoint and namespace behavior before introducing nested pauses.

## Decide whether a subgraph is worthwhile

The computations here could be ordinary functions. Subgraphs are useful when the child has meaningful branches, independent testing needs or several reusable nodes. Nested graphs add invocation overhead and another trace boundary. Preserve clear names so an operator can locate a failure in either the parent mapping or the child logic.

## Interview questions

### Why wrap this child instead of registering it directly?

The schemas use different field names and units. The wrapper translates the contract and returns exactly one parent update.

### Can a subgraph guarantee isolation from sensitive data?

A narrow data mapping reduces unnecessary exposure. Code in the same process still shares its broader runtime privileges, so access controls remain necessary.

### How would you test a child upgrade?

Keep fixed input-output cases for its public contract, then run parent cases at the unit conversion boundaries and verify that unrelated state is unchanged.

## Revision

Use shared channels when their semantics agree. Otherwise map a small explicit child contract, verify units and test each graph independently.
