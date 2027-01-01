{"id": "lg-stream", "p": "ai", "g": "Agentic AI", "title": "Streaming", "level": "Intermediate", "tags": ["Stream graph progress without confusing an update with the final state", "LangGraph"], "prerequisites": "Graph state updates, event iteration and user interfaces", "related": ["lg-nodes", "lg-edges", "ai-stream"], "sources": {"LangGraph · Streaming": "https://docs.langchain.com/oss/python/langgraph/streaming", "LangGraph · Graph API": "https://docs.langchain.com/oss/python/langgraph/graph-api", "LangGraph · Subgraphs": "https://docs.langchain.com/oss/python/langgraph/use-subgraphs"}, "date": "2027-01-01", "module": "LangGraph"}

## Stream graph progress without confusing an update with the final state

A learner waits while a tutor retrieves passages and creates a revision card. Showing the completed search before the card is ready can make a slow operation easier to understand. The application must still distinguish a progress update from a completed answer. A passage count alone says nothing about whether synthesis succeeded.

LangGraph can stream different views of an execution. The updates mode exposes values returned by individual nodes. The values mode reports the state after a step. Messages mode is useful for model output fragments. The unit of information differs across these modes, so the consumer should explicitly select the mode and response format it understands.

## Choose what the interface needs

An updates consumer can translate node names into simple progress messages. It should avoid blindly displaying the full update dictionary. A retrieval node could return a large passage or an internal identifier that does not belong on a progress screen. For a completed answer, select the expected result field and verify that the execution has finished successfully.

A values stream can simplify inspection when reducers combine many incoming updates. Reconstructing full state from updates requires implementing the correct reducer for each key. Ordinary dictionary replacement would lose accumulated values. This exercise requests both views from the same run so the comparison does not trigger a second retrieval.

```dot
"Graph invocation" -> "Lookup update"
"Lookup update" -> "Progress display"
"Graph invocation" -> "State snapshots"
"State snapshots" -> "Final state"
"Progress display" -> "Wait for completion"
"Final state" -> "Display verified card"
```

## Worked example

Use a graph that appends stage labels to an audit list. Each node returns just one label. Consume both updates and values through the version-one streaming format supported by the pinned release. Compare the raw final-node update with the last accumulated snapshot.

## Implementation

Install the required packages in a virtual environment with `python -m pip install langgraph==1.3.6`.

Save as `lg-stream.py` and run `python lg-stream.py` with Python 3.11 or newer.

```python
# dependency langgraph==1.3.6
import operator
from typing import Annotated, TypedDict
from langgraph.graph import START, END, StateGraph

class State(TypedDict, total=False):
    topic: str
    fact: str
    card: str
    steps: Annotated[list[str], operator.add]

def search(state):
    return {"fact": {"queue": "FIFO"}[state["topic"]], "steps": ["searched"]}

def compose(state):
    return {"card": f"{state['topic']} uses {state['fact']}", "steps": ["written"]}

builder = StateGraph(State)
builder.add_node("search", search)
builder.add_node("compose", compose)
builder.add_edge(START, "search")
builder.add_edge("search", "compose")
builder.add_edge("compose", END)
app = builder.compile()

latest, changes = {}, []
for mode, chunk in app.stream({"topic": "queue"},
                              stream_mode=["updates", "values"], version="v1"):
    if mode == "updates":
        for node, delta in chunk.items():
            changes.append((node, delta["steps"]))
            print("completed", node)
    elif mode == "values":
        latest = chunk
assert changes == [("search", ["searched"]), ("compose", ["written"])]
assert latest["steps"] == ["searched", "written"]
print("last update", changes[-1][1])
print("all steps", latest["steps"])
print(latest["card"])
```

```text
completed search
completed compose
last update ['written']
all steps ['searched', 'written']
queue uses FIFO
```

## Reading the result

The compose update contains only written. The accumulated state contains both searched and written because the list reducer has combined both updates. The program retains the latest values object and publishes the card only after the iterator ends normally. A graph that supports interrupts must also check for a paused state before treating the last snapshot as final.

The example consumes a single synchronous stream from a sequential graph. In parallel branches, update order may depend on timing. A progress display should identify the completed node and run instead of assuming a fixed event position. Nested graphs may also require namespace information to distinguish repeated node names.

## Estimate the data volume

If a growing list receives one item per step, sending the full list after every step can transmit a quadratic number of list elements. Streaming small updates reduces duplicated transfer. Retain an authoritative final result for reconciliation after disconnection. A browser reconnect should not cause a second write simply to reproduce progress events.

## Interview questions

### Can a node generate several visible tokens before its update appears?

A model inside the node can stream token events before the node returns a state update. Treat token fragments as provisional until the result is complete.

### Why explicitly select the response format?

Stream formats can wrap or label events differently. A consumer written for tuples should declare its expected format and have a compatibility test when upgrading.

### What happens if the second node raises after search finishes?

The UI can report that search succeeded while synthesis failed. Avoid presenting the previous intermediate state as a completed card.

## Revision

Choose a stream mode that matches the consumer. Distinguish node deltas from reduced state, track completion and keep private fields out of progress messages.
