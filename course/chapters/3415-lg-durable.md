{"id": "lg-durable", "p": "ai", "g": "Agentic AI", "title": "Durable execution", "level": "Advanced", "tags": ["Reuse completed work when a durable workflow resumes", "LangGraph"], "prerequisites": "Checkpoints, replay, interrupts and idempotency", "related": ["lg-persist", "lg-interrupt", "agent-action"], "sources": {"LangGraph · Persistence and durable execution": "https://docs.langchain.com/oss/python/langgraph/durable-execution", "LangGraph · Functional API": "https://docs.langchain.com/oss/python/langgraph/functional-api", "LangGraph · Persistence": "https://docs.langchain.com/oss/python/langgraph/persistence"}, "date": "2027-01-01", "module": "LangGraph"}

## Reuse completed work when a durable workflow resumes

A course assistant fetches a report, asks the learner whether to include it and then prepares a response. The report is expensive to compute. A pause for review should preserve what was already obtained. Repeating a fetch can waste time and, if the source changes, return a different report from the one the learner reviewed.

Durable execution records enough information to continue a workflow after a pause or failure. The LangGraph Functional API lets a developer mark a workflow entry point and individual tasks. On resume the entry point can replay from its beginning. Previously completed task results can be recovered from the persisted execution rather than recomputed.

## Decide what belongs in a task

Any operation whose result must stay stable across replay needs deliberate treatment. A lookup that returns the current time, a random choice or a network response can change on a second execution. Wrap meaningful work in tasks, pass explicit inputs and keep the surrounding control flow deterministic. Task calls must retain a compatible order across the replay.

A task boundary is also a possible failure boundary. If an external write succeeds and a crash occurs before the runtime records the completed task, replay may attempt it again. Use a business operation identity and a receiver that can return the previous receipt. Reusing completed tasks and safely retrying unfinished effects solve different problems.

```dot
"Entry point" -> "Fetch task"
"Fetch task" -> "Persist result"
"Persist result" -> "Pause for review"
"Pause for review" -> "Replay entry point"
"Replay entry point" -> "Use saved task result"
"Use saved task result" -> "Finish report"
```

## Worked example

Count entry-point calls and actual task executions. A first invocation reads a catalog value and pauses. Change the catalog while the workflow is paused, then approve the original report. The response should still reflect the reviewed value. Start a new thread to check that it reads the new version.

## Implementation

Install the required packages in a virtual environment with `python -m pip install langgraph==1.3.6`.

Save as `lg-durable.py` and run `python lg-durable.py` with Python 3.11 or newer.

```python
# dependency langgraph==1.3.6
from langgraph.func import entrypoint, task
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.types import interrupt, Command

catalog = {"trees": "edition 1"}
started, fetched = [], []

@task
def read_report(topic: str) -> str:
    fetched.append(topic)
    return catalog[topic]

@entrypoint(checkpointer=InMemorySaver())
def report(topic: str) -> str:
    started.append(topic)
    value = read_report(topic).result()
    approved = interrupt({"review": value})
    return value if approved is True else "declined"

a = {"configurable": {"thread_id": "A"}}
b = {"configurable": {"thread_id": "B"}}
report.invoke("trees", a)
assert report.get_state(a).next
catalog["trees"] = "edition 2"
print(report.invoke(Command(resume=True), a))
print("entries", len(started), "reads", len(fetched))
assert len(started) == 2 and len(fetched) == 1
report.invoke("trees", b)
print(report.invoke(Command(resume=True), b))
assert len(fetched) == 2
```

```text
edition 1
entries 2 reads 1
edition 2
```

## Reading the result

The entry point runs twice for thread A, but the read task runs once. The resume returns edition one even after the in-memory source changes. Thread B is a new execution and obtains edition two. The counters are deliberately placed on opposite sides of the task boundary so the trace exposes replay.

Using an in-memory saver isolates replay behavior within a process. For crash recovery, replace it with persistent storage and test reconnection in a new worker. Decide whether the task should use a frozen report or fresh information. A policy requiring current evidence should revalidate the revision after review and request another decision if the content changed.

## Manage durability costs

Persisting a small metadata record is cheaper than storing an entire document at each step. Use immutable artifact references when the storage system guarantees their availability. Evaluate how much completed work can be lost under the selected durability settings. Changes to the sequence of tasks or interrupts can affect in-flight runs, so plan migrations explicitly.

## Interview questions

### Why does the counter outside the task increment twice?

The entry point executes again during resume to reconstruct control flow. The saved task result prevents a second execution of the completed read.

### Does the recovered result act as a global cache?

The result belongs to this workflow execution and its replay. A separate thread runs the task again unless a distinct caching mechanism applies.

### What makes a task safe to repeat after an uncertain failure?

A pure computation is naturally repeatable with stable inputs. An external change needs an operation key, an atomic effect or another way to reconcile its outcome.

## Revision

Keep orchestration deterministic, persist meaningful task results and expect replay. Test the distinction between repeated entry-point code and reused work, then protect external effects separately.
