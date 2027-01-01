{"id": "fw-langgraph", "p": "ai", "g": "Agentic AI", "title": "LangGraph", "level": "Intermediate", "tags": ["Compile an explicit LangGraph workflow with a conditional branch", "Frameworks"], "prerequisites": "State machines, graph edges and typed dictionaries", "related": ["agent-workflows", "agent-loop", "checkpoint"], "sources": {"LangGraph · Overview": "https://docs.langchain.com/oss/python/langgraph/overview", "LangGraph · Graph API": "https://docs.langchain.com/oss/python/langgraph/graph-api", "LangGraph · Workflows and agents": "https://docs.langchain.com/oss/python/langgraph/workflows-agents"}, "date": "2027-01-01", "module": "Frameworks"}

## Compile an explicit LangGraph workflow with a conditional branch

A course assistant accepts an exercise topic and a time allowance. It should suggest a short lesson when one fits, ask for a longer block when necessary and request clarification for an unknown subject. The product owner wants those paths to be visible and testable. An explicit graph makes the choice of next step part of the program.

LangGraph provides a state graph in which nodes read state and return updates. Edges describe the order of execution. A conditional edge runs a routing function after a node updates the state. The router returns the label of the next path. Special start and end markers identify where execution begins and where a path completes.

## Choose the state contract

Separate caller inputs from derived evidence and final output. Here the input contains topic and available minutes. A lookup writes the lesson duration or an explicit missing value. The output contains a recommendation and a route label. The intermediate fields let a developer verify that routing used the correct evidence.

A TypedDict helps readers and type checkers understand expected keys. It does not validate arbitrary runtime data on its own. Reject invalid input before invoking the graph or add a validation node. Use a compiled graph across several requests, giving each invocation its own starting state.

```dot
"START" -> "Lookup"
"Lookup" -> "Suggest lesson"
"Lookup" -> "Explain shortfall"
"Lookup" -> "Clarify topic"
"Suggest lesson" -> "END"
"Explain shortfall" -> "END"
"Clarify topic" -> "END"
```

## Worked example

Create three branches using a state graph. A duration exactly equal to the allowance should count as a fit. The router must distinguish a missing duration from an actual time shortage. Compile the graph once and invoke it with three different inputs.

## Implementation

Install the required packages in a virtual environment with `python -m pip install langgraph==1.3.6`.

Save as `fw-langgraph.py` and run `python fw-langgraph.py` with Python 3.11 or newer.

```python
# dependency langgraph==1.3.6
from typing import TypedDict
from langgraph.graph import START, END, StateGraph

class State(TypedDict, total=False):
    topic: str
    available: int
    duration: int | None
    result: str
    route: str

def lookup(state: State):
    return {"duration": {"graphs": 20, "stacks": 10}.get(state["topic"])}

def choose(state: State):
    if state["duration"] is None:
        return "clarify"
    return "suggest" if state["duration"] <= state["available"] else "shortfall"

def suggest(state: State):
    return {"route": "suggest", "result": f"Study {state['topic']}"}

def shortfall(state: State):
    gap = state["duration"] - state["available"]
    return {"route": "shortfall", "result": f"Need {gap} more minutes"}

def clarify(state: State):
    return {"route": "clarify", "result": "Choose a known topic"}

builder = StateGraph(State)
builder.add_node("lookup", lookup)
builder.add_edge(START, "lookup")
branches = {"suggest": suggest, "shortfall": shortfall, "clarify": clarify}
for name, handler in branches.items():
    builder.add_node(name, handler)
    builder.add_edge(name, END)
builder.add_conditional_edges("lookup", choose, {key: key for key in branches})
app = builder.compile()

def recommend(topic, minutes):
    if type(minutes) is not int or minutes < 0 or not isinstance(topic, str):
        raise ValueError("invalid input")
    return app.invoke({"topic": topic.lower(), "available": minutes})

for request in [("Stacks", 10), ("Graphs", 12), ("Trees", 15)]:
    state = recommend(*request)
    print(state["route"], state["result"])
assert recommend("trees", 30)["duration"] is None
assert recommend("graphs", 20)["route"] == "suggest"
```

```text
suggest Study stacks
shortfall Need 8 more minutes
clarify Choose a known topic
```

## Reading the result

The lookup runs before the routing function, so the router sees an updated duration. Exactly ten minutes fits stacks. Graphs needs eight more minutes than the second request allows. Trees is absent and reaches the clarification branch. The recommendation nodes return only the fields they own. The earlier topic and duration remain available in the resulting state.

Each run performs one lookup and one branch action. No model, database or checkpointer is required. The explicit graph adds structure beyond a single conditional statement. Its value grows when paths contain several operations, pauses, retry rules or checkpoints. A small pure calculation can stay an ordinary function.

## Extend the workflow carefully

To add a model-generated explanation, place a model node after verified selection and pass only the selected topic and duration. Validate that the explanation preserves those facts. If parallel branches write the same field, define how to merge their updates. The current branches are mutually exclusive, so no concurrent merge is needed.

## Interview questions

### What changes when the builder is compiled?

The builder describes nodes and transitions. Compilation prepares a runnable graph and checks structural requirements. The application still needs tests for branch semantics.

### Why return partial updates from nodes?

Each node can own a small part of state without rebuilding other fields. This makes data flow easier to inspect and reduces accidental overwrites.

### What is the difference between a conditional edge and a node?

A node contributes a state update. A conditional edge selects the next path from the available state. Keeping these roles distinct simplifies tests.

## Revision

Give a graph an explicit state contract and visible branch conditions. Compile once, test every route and keep the evidence used by each decision observable.
