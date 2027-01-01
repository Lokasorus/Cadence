{"id": "lg-interrupt", "p": "ai", "g": "Agentic AI", "title": "Interrupts", "level": "Intermediate", "tags": ["Pause a running graph and resume with a checked answer", "LangGraph"], "prerequisites": "Checkpointers, node execution and input validation", "related": ["lg-persist", "lg-nodes", "pattern-human"], "sources": {"LangGraph · Interrupts": "https://docs.langchain.com/oss/python/langgraph/interrupts", "LangGraph · Persistence": "https://docs.langchain.com/oss/python/langgraph/persistence", "LangGraph · Testing": "https://docs.langchain.com/oss/python/langgraph/test"}, "date": "2027-01-01", "module": "LangGraph"}

## Pause a running graph and resume with a checked answer

A learner says “review trees” without specifying whether they mean data structures or decision trees. The graph can identify two choices but has no evidence about the intended subject. Holding a network request open until the learner responds would tie up application resources. A graph interrupt turns the unresolved choice into a resumable boundary.

A node calls `interrupt` with a serializable payload that describes what it needs. On the initial run the graph pauses and exposes an interrupt record. The caller presents the payload to the learner. A later invocation supplies a resume command using the same thread and checkpointer. The node starts again, and the interrupt expression can now return the supplied answer.

## Design for re-entry

Code before the interrupt may execute again when the node restarts. A database insert, notification or paid request placed there could occur twice. Put expensive preparation in a previous node that returns a state update. Keep the code before the pause deterministic and repeatable. A decision after the pause still requires validation because the caller can submit an unexpected value.

Use a local in-memory checkpointer while learning the protocol. It retains the pending state within this process. For a pause that must survive a restart, use a durable backend and a stable thread identity.

```dot
"Collect choices" -> "Ask node"
"Ask node" -> "Interrupt payload"
"Interrupt payload" -> "Learner response"
"Learner response" -> "Resume same thread"
"Resume same thread" -> "Restart ask node"
"Restart ask node" -> "Validate and finish"
```

## Worked example

Record how often each node enters. The collection step returns two lesson identifiers. The second step pauses and later receives a selected identifier. Verify that the expensive preparation runs once while the interrupting node is entered twice. Repeat the exercise on a new thread using an invalid choice.

## Implementation

Install the required packages in a virtual environment with `python -m pip install langgraph==1.3.6`.

Save as `lg-interrupt.py` and run `python lg-interrupt.py` with Python 3.11 or newer.

```python
# dependency langgraph==1.3.6
from typing import TypedDict
from langgraph.graph import START, END, StateGraph
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.types import Command, interrupt

class Choice(TypedDict, total=False):
    topic: str
    options: list[str]
    selected: str

entries = []

def prepare(state):
    entries.append("prepare")
    return {"options": ["binary-trees", "decision-trees"]}

def ask(state):
    entries.append("ask")
    value = interrupt({"topic": state["topic"], "options": state["options"]})
    if value not in state["options"]:
        return {"selected": "invalid selection"}
    return {"selected": value}

graph = StateGraph(Choice)
graph.add_node("prepare", prepare)
graph.add_node("ask", ask)
graph.add_edge(START, "prepare")
graph.add_edge("prepare", "ask")
graph.add_edge("ask", END)
app = graph.compile(checkpointer=InMemorySaver())

def choose(key, reply):
    config = {"configurable": {"thread_id": key}}
    paused = app.invoke({"topic": "trees"}, config)
    question = paused["__interrupt__"][0].value
    assert question["options"] == ["binary-trees", "decision-trees"]
    assert app.get_state(config).next == ("ask",)
    resumed = app.invoke(Command(resume=reply), config)
    assert not app.get_state(config).next
    return resumed["selected"]

print(choose("one", "binary-trees"))
print(entries)
assert entries == ["prepare", "ask", "ask"]
print(choose("two", "unknown"))
```

```text
binary-trees
['prepare', 'ask', 'ask']
invalid selection
```

## Reading the result

The first call reaches ask and pauses before it can return a selection. The same thread's resume command restarts ask. The saved options are still available, so the identifier can be checked directly. The second thread reaches an explicit invalid-selection result. A real application could request another answer with a bounded number of attempts.

The entries list is instrumentation that deliberately reveals replay. It would be a poor place to store production progress. Use the checkpointer for control state and preserve stable interrupt ordering if a node needs several questions. Changing the order during a deployment can associate an old answer with a different question.

## Handle abandoned requests

Record when a review becomes stale and provide a way to dismiss it. Avoid retaining more input than is necessary to reconstruct the choice. If options may change during the pause, compare the saved catalog revision with the current revision before using the selected identifier.

## Interview questions

### Why send a resume command instead of the next dictionary of inputs?

A resume command supplies the value awaited by an interrupt. Ordinary input starts an invocation with a state update and has different semantics.

### What happens if the process exits with an in-memory saver?

Its stored checkpoints disappear. A new process needs a persistent saver and the correct thread information to continue the paused run.

### Why avoid a broad exception handler around interrupt?

The runtime uses a control signal to suspend execution. Catching and converting that signal into an ordinary response can prevent the intended pause.

## Revision

Store preparation before the interrupting node, expect re-entry and resume on the correct thread. Validate the returned choice against current allowed options.
