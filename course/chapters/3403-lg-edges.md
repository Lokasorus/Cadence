{"id": "lg-edges", "p": "ai", "g": "Agentic AI", "title": "Edges", "level": "Intermediate", "tags": ["Connect independent steps and wait for all required inputs", "LangGraph"], "prerequisites": "Graph nodes, dependencies and parallel work", "related": ["lg-nodes", "agent-workflows", "parallel-tools"], "sources": {"LangGraph · Graph API": "https://docs.langchain.com/oss/python/langgraph/graph-api", "LangGraph · Build checklist for the Graph API": "https://docs.langchain.com/oss/python/langgraph/use-graph-api", "LangGraph · Concurrent state updates": "https://docs.langchain.com/oss/python/langgraph/errors/INVALID_CONCURRENT_GRAPH_UPDATE"}, "date": "2027-01-01", "module": "LangGraph"}

## Connect independent steps and wait for all required inputs

A revision assistant builds a card from a topic name and the amount of time available. One step looks up the lesson duration. Another checks how many pages the learner has already read. A third step estimates the remaining effort. The two reads can begin together. The estimate must wait until both results exist.

An edge in a LangGraph workflow specifies where execution can proceed. A normal edge from A to B schedules B after A completes. Multiple outgoing edges can schedule independent nodes for the next graph step. When a downstream node must wait for a specific set of predecessors, use a single join edge that lists those nodes as the start.

## Understand the execution boundary

LangGraph organizes work into supersteps. Nodes scheduled together read the state for that step. Their updates become visible through the runtime's update rules at the step boundary. One branch should not assume it can observe another branch's in-progress mutation. Connect dependent work with edges.

In the exercise one branch contains an extra normalization step. If the estimate starts as soon as the shorter branch ends, the longer branch may still be preparing its result. A join expresses the actual dependency even when the paths have different lengths. Different branches also write different state keys, avoiding a simultaneous overwrite.

```dot
"START" -> "Load total pages"
"START" -> "Read bookmark"
"Read bookmark" -> "Normalize position"
"Load total pages" -> "Estimate remaining"
"Normalize position" -> "Estimate remaining"
"Estimate remaining" -> "END"
```

## Worked example

The catalog reports thirty pages. A bookmark stores a zero-based index for the last completed page, so index nine means ten pages have been completed. Join the catalog result with the normalized bookmark. Verify that the estimate runs only once and receives both fields.

## Implementation

Install the required packages in a virtual environment with `python -m pip install langgraph==1.3.6`.

Save as `lg-edges.py` and run `python lg-edges.py` with Python 3.11 or newer.

```python
# dependency langgraph==1.3.6
from typing import TypedDict
from langgraph.graph import START, END, StateGraph

class State(TypedDict, total=False):
    key: str
    total: int
    last_index: int
    completed: int
    remaining: int

def pages(state):
    return {"total": {"trees": 30, "queues": 12}[state["key"]]}

def position(state):
    return {"last_index": {"trees": 9, "queues": -1}[state["key"]]}

def normalize(state):
    return {"completed": state["last_index"] + 1}

observations = []
def estimate(state):
    total, done = state["total"], state["completed"]
    if not 0 <= done <= total:
        raise ValueError("bookmark out of range")
    observations.append((total, done))
    return {"remaining": total - done}

builder = StateGraph(State)
for node in [pages, position, normalize, estimate]:
    builder.add_node(node.__name__, node)
builder.add_edge(START, "pages")
builder.add_edge(START, "position")
builder.add_edge("position", "normalize")
builder.add_edge(["pages", "normalize"], "estimate")
builder.add_edge("estimate", END)
graph = builder.compile()

for key in ["trees", "queues"]:
    print(key, graph.invoke({"key": key})["remaining"])
print(observations)
assert observations == [(30, 10), (12, 0)]
```

```text
trees 20
queues 12
[(30, 10), (12, 0)]
```

## Reading the result

The first pair of nodes can run in the same superstep. The bookmark branch then computes a completed count. The join waits for pages and normalize, so estimate sees thirty and ten together. For queues the sentinel index of minus one becomes zero completed pages. The observation log confirms one estimate per invocation.

The log is test instrumentation in a single-process demonstration. A shared mutable list would be unsuitable for concurrent graph runs. Tag real traces with a run identity and avoid making program behavior depend on which independent branch happened to finish first.

## Analyze the critical path

With capacity for concurrent reads, the expected latency includes the slower of the pages lookup and the bookmark-plus-normalization path, followed by the estimate. All work still consumes resources. A join also inherits the reliability of its prerequisites. If one branch is optional, represent its failure as an explicit data outcome so that the downstream node can decide whether to continue.

## Interview questions

### Why use a list of start nodes for the join?

It expresses a requirement that both predecessors finish. Two independent incoming triggers can schedule work at different times when the branches have different lengths.

### Can both branches assign the same state field?

Concurrent updates need a defined combination rule for that key. Use distinct fields when they represent different facts, or a reducer when merging is meaningful.

### What does the edge to END accomplish?

It declares that this path has no further work after the estimate. A graph with other active branches still has to account for their completion.

## Revision

Use outgoing edges for independent work and an explicit join for required inputs. Respect superstep visibility and measure the longest dependent path.
