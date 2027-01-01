{"id": "lg-persist", "p": "ai", "g": "Agentic AI", "title": "Persistence", "level": "Intermediate", "tags": ["Recover a thread from a file-backed LangGraph checkpoint", "LangGraph"], "prerequisites": "Graph state, reducers and database transactions", "related": ["lg-reducers", "mem-persistence", "checkpoint"], "sources": {"LangGraph · Persistence": "https://docs.langchain.com/oss/python/langgraph/persistence", "LangGraph · SQLite checkpoint saver": "https://reference.langchain.com/python/langgraph.checkpoint.sqlite/SqliteSaver", "LangGraph · Persistence and durable execution": "https://docs.langchain.com/oss/python/langgraph/durable-execution"}, "date": "2027-01-01", "module": "LangGraph"}

## Recover a thread from a file-backed LangGraph checkpoint

A learner starts a list of review topics on Monday. On Tuesday the application starts a new Python process. The original graph object no longer exists, but the learner expects their list to remain available. We need a storage boundary that survives rebuilding the graph and keeps unrelated conversations separate.

A checkpointer stores graph snapshots under a thread identifier. A snapshot includes state values and execution metadata, including the nodes expected to run next. A completed graph can have saved state and no pending nodes. Supplying new input on that thread starts another invocation against the saved state. Resuming incomplete work uses a different input contract.

## Choose what should accumulate

Suppose the state contains an incoming topic and a list of reviewed topics. The incoming topic should replace its previous value. The history should accumulate entries. Declaring a reducer for the list makes that distinction explicit. A second invocation on the same thread must supply only the new information. Resending the entire previous history to an append reducer can duplicate entries.

For a local exercise a SQLite saver provides a file that can be closed and reopened. Keep the compiled graph inside the saver's context manager. After that context exits the database connection is no longer available. A service should manage the connection lifecycle and match its concurrency requirements to a suitable persistence backend.

```dot
"Thread A and topic" -> "Graph update"
"Graph update" -> "SQLite checkpoint"
"SQLite checkpoint" -> "Close connection"
"Close connection" -> "Reopen and compile"
"Reopen and compile" -> "Load thread A"
"Reopen and compile" -> "Separate thread B"
```

## Worked example

Store queues on thread A, close the connection and construct a fresh graph using the same database path. Inspect the recovered history before adding trees. Start a second thread for graphs and verify that its input has no effect on A. A temporary directory removes the database after the demonstration.

## Implementation

Install the required packages in a virtual environment with `python -m pip install langgraph==1.3.6 langgraph-checkpoint-sqlite==3.2.0`.

Save as `lg-persist.py` and run `python lg-persist.py` with Python 3.11 or newer.

```python
# dependency langgraph==1.3.6 langgraph-checkpoint-sqlite==3.2.0
import operator
from pathlib import Path
from tempfile import TemporaryDirectory
from typing import Annotated, TypedDict
from langgraph.checkpoint.sqlite import SqliteSaver
from langgraph.graph import START, END, StateGraph

class Study(TypedDict, total=False):
    topic: str
    history: Annotated[list[str], operator.add]

def remember(state):
    return {"history": [state["topic"]]}

def build(saver):
    graph = StateGraph(Study)
    graph.add_node("remember", remember)
    graph.add_edge(START, "remember")
    graph.add_edge("remember", END)
    return graph.compile(checkpointer=saver)

def thread(key):
    return {"configurable": {"thread_id": key}}

with TemporaryDirectory() as folder:
    filename = str(Path(folder) / "study.sqlite")
    with SqliteSaver.from_conn_string(filename) as saver:
        first = build(saver)
        first.invoke({"topic": "queues"}, thread("A"))

    with SqliteSaver.from_conn_string(filename) as saver:
        second = build(saver)
        snapshot = second.get_state(thread("A"))
        print("recovered", snapshot.values["history"])
        assert not snapshot.next
        a = second.invoke({"topic": "trees"}, thread("A"))
        b = second.invoke({"topic": "graphs"}, thread("B"))
        print("A", a["history"])
        print("B", b["history"])
        assert second.get_state(thread("A")).values["history"] == ["queues", "trees"]
        assert b["history"] == ["graphs"]
```

```text
recovered ['queues']
A ['queues', 'trees']
B ['graphs']
```

## Reading the result

The first connection writes queues. Reopening the file returns that value through a new graph instance. The empty next tuple indicates no scheduled node is waiting. The new invocation overwrites topic with trees and appends one history item. Thread B starts with an independent history despite sharing the same database.

This program tests connection closure and recovery within one Python process. It does not reproduce a power loss. The append reducer also preserves deliberate repeats. A retry of a completed invocation would need an event identity and a deduplicating reducer if duplicate entries were unacceptable.

## Budget for retained state

Growing lists increase the amount of data processed by reducers and retained across checkpoints. Use a bounded working history and a separately managed archive when needed. Define a deletion policy for the saved snapshots. Derive thread ownership from the authenticated application session before reading or writing a checkpoint.

## Interview questions

### Is a thread ID a permission check?

It identifies stored state. The application must independently establish that the current user may access that thread.

### Why inspect the pending nodes during recovery?

A completed thread and an interrupted computation can both contain useful state. Pending tasks and interrupt metadata help decide whether to start a turn or continue a paused one.

### Does the checkpointer guarantee a tool will never run twice?

A remote effect can finish before its local acknowledgement is saved. Use stable operation IDs and an independent receipt or reconciliation policy for external effects.

## Revision

Compile the graph with a saver whose lifetime covers the run. Recover the same authorized thread, inspect pending work and match each state key to its intended update rule.
