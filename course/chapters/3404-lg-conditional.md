{"id": "lg-conditional", "p": "ai", "g": "Agentic AI", "title": "Conditional edges", "level": "Intermediate", "tags": ["Choose the next graph node from verified evidence", "LangGraph"], "prerequisites": "Graph edges, classification and route labels", "related": ["lg-edges", "fw-langgraph", "pattern-routing"], "sources": {"LangGraph · Graph API": "https://docs.langchain.com/oss/python/langgraph/graph-api", "LangGraph · Build checklist for the Graph API": "https://docs.langchain.com/oss/python/langgraph/use-graph-api", "LangGraph · Workflows and agents": "https://docs.langchain.com/oss/python/langgraph/workflows-agents"}, "date": "2027-01-01", "module": "LangGraph"}

## Choose the next graph node from verified evidence

A learner searches for a chapter called Indexes. Two tracks contain that title. Returning the first result would make the chosen lesson depend on storage order. The graph needs different behavior when the search finds zero, one or multiple authorized matches.

A conditional edge attaches a routing function to a source node. The function reads the state after that node has contributed its update. It returns a route label, and a path map translates the label into a destination node. Labels such as ambiguous and unique describe domain outcomes. The destination names can then change without changing the meaning of the classification.

## Make the routing function total

For every valid lookup outcome there should be an explicit path. An unavailable catalog is different from a successful lookup containing no matches. Testing the length of an empty list alone would merge those conditions. Give the state a separate service status and check it before counting results.

Keep routing functions deterministic and inexpensive. If deciding the route needs an external model call, perform that call in a node, validate the resulting category and store it. The edge can then select among known labels. Avoid scheduling an unconditional edge from the same source unless the additional work is genuinely intended to run alongside the conditional path.

```dot
"Catalog result" -> "Check status"
"Check status" -> "Unavailable"
"Check status" -> "Count visible matches"
"Count visible matches" -> "No results"
"Count visible matches" -> "Open unique ID"
"Count visible matches" -> "Ask for track"
```

## Worked example

Use four small catalog fixtures. An unavailable service returns an empty row list and a false availability flag. A true empty result has the same row count and a different flag. The other two fixtures exercise one and multiple matches. Test the router directly and then invoke the compiled graph.

## Implementation

Install the required packages in a virtual environment with `python -m pip install langgraph==1.3.6`.

Save as `lg-conditional.py` and run `python lg-conditional.py` with Python 3.11 or newer.

```python
# dependency langgraph==1.3.6
from typing import Literal, TypedDict
from langgraph.graph import START, END, StateGraph

class Search(TypedDict, total=False):
    title: str
    online: bool
    ids: list[str]
    answer: str

def lookup(state):
    key = state["title"]
    rows = {"Indexes": ["db-index", "hld-index"], "Queues": ["queue"]}.get(key, [])
    return {"online": key != "offline", "ids": rows}

def route(state) -> Literal["error", "empty", "unique", "ambiguous"]:
    if not state["online"]:
        return "error"
    size = len(state["ids"])
    return "empty" if size == 0 else "unique" if size == 1 else "ambiguous"

def open_lesson(state):
    return {"answer": "Open " + state["ids"][0]}

builder = StateGraph(Search)
builder.add_node("lookup", lookup)
builder.add_node("retry_later", lambda _: {"answer": "Catalog unavailable"})
builder.add_node("suggest_search", lambda _: {"answer": "Try a different title"})
builder.add_node("open_lesson", open_lesson)
builder.add_node("select_track", lambda _: {"answer": "Choose a track"})
paths = {"error": "retry_later", "empty": "suggest_search",
         "unique": "open_lesson", "ambiguous": "select_track"}
builder.add_edge(START, "lookup")
builder.add_conditional_edges("lookup", route, paths)
for destination in paths.values():
    builder.add_edge(destination, END)
app = builder.compile()

assert route({"online": False, "ids": []}) == "error"
assert route({"online": True, "ids": []}) == "empty"
for title in ["Indexes", "Queues", "Unknown", "offline"]:
    print(title, app.invoke({"title": title})["answer"])
```

```text
Indexes Choose a track
Queues Open queue
Unknown Try a different title
offline Catalog unavailable
```

## Reading the result

Indexes has two possible IDs and reaches the selection node. Queues has one and can open directly. An unknown title suggests another search. The unavailable fixture takes a separate path even though it has no returned rows. The lesson IDs are illustrative. A real implementation should retain the permanent identifiers supplied by its own catalog.

The router performs a status test and a list-length check. For a Python list both are constant-time operations. Retrieval is likely to dominate latency. Apply visibility rules before classifying the result so the clarification step does not imply that private lessons exist.

## Maintain a branch matrix

For each route record a minimal state, expected destination and expected outward response. Include boundary cases with stale data or a failed lookup. A descriptive label map and Literal return type make possible paths easy to inspect. They do not replace a runtime check if categories come from a model or another untrusted source.

## Interview questions

### Why separate a routing label from a node name?

The label expresses a stable decision, while a destination is an implementation choice. Several outcomes can share one handler when the application permits it.

### Can a conditional edge start more than one branch?

A routing function can return multiple destinations for parallel work. This example intentionally selects exactly one response to avoid contradictory messages.

### How do you handle an unknown classifier label?

Validate it before routing, report the unexpected value through a controlled diagnostic and use a defined review or failure path.

## Revision

Route from current evidence, distinguish absent data from unavailable services and test each branch through both the selector and the compiled graph.
