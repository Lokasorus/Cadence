{"id": "lg-approval", "p": "ai", "g": "Agentic AI", "title": "Human approval", "level": "Advanced", "tags": ["Approve one exact revision before saving it", "LangGraph"], "prerequisites": "Interrupts, authorization and version checks", "related": ["lg-interrupt", "tool-approval", "agent-action"], "sources": {"LangGraph · Interrupts": "https://docs.langchain.com/oss/python/langgraph/interrupts", "LangChain · Human review": "https://docs.langchain.com/oss/python/langchain/human-in-the-loop", "LangGraph · Persistence and durable execution": "https://docs.langchain.com/oss/python/langgraph/durable-execution"}, "date": "2027-01-01", "module": "LangGraph"}

## Approve one exact revision before saving it

A planning graph suggests extending a revision session from twenty minutes to thirty. The learner opens the approval screen, then changes the session on another device. A delayed approval now describes a different change from the one that would actually happen. The graph needs to preserve the proposal and test whether it is still applicable.

A human approval flow needs a preview, a trusted decision and an execution gate. The preview contains the resource identity, the old and proposed values and the revision the user saw. The application authenticates the person who responds. The write step checks that the resource has not changed since the preview.

## Distinguish the two decisions

An interrupt suspends control flow. It does not establish the identity of the person supplying a resume command. The host must validate the current account and select the corresponding thread before resuming it. A second permission check at execution protects against changes that occurred during the pause.

A separate commit node has two advantages. The review node can be re-entered without changing the planner. The commit node can also enforce idempotency if a completed operation is replayed. For this local experiment a dictionary holds both the resource and receipts. A persistent deployment needs an atomic storage operation connecting the receipt with the change.

```dot
"Prepare exact preview" -> "Wait for approval"
"Wait for approval" -> "Decline"
"Wait for approval" -> "Commit node"
"Commit node" -> "Check receipt and revision"
"Check receipt and revision" -> "Apply once"
"Check receipt and revision" -> "Refresh preview"
```

## Worked example

The fixture models one authenticated owner. Prepare three independent approvals. First accept an unchanged proposal, then decline another and finally approve a proposal after the session has been edited elsewhere. A duplicate call to the commit function should return the original receipt without another increment.

## Implementation

Install the required packages in a virtual environment with `python -m pip install langgraph==1.3.6`.

Save as `lg-approval.py` and run `python lg-approval.py` with Python 3.11 or newer.

```python
# dependency langgraph==1.3.6
from typing import TypedDict
from langgraph.graph import START, END, StateGraph
from langgraph.types import interrupt, Command
from langgraph.checkpoint.memory import InMemorySaver

class Edit(TypedDict, total=False):
    operation: str
    before: int
    after: int
    revision: int
    approved: bool
    status: str

slot = {"minutes": 20, "revision": 1}
receipts = {}

def preview(state):
    return {"before": slot["minutes"], "revision": slot["revision"]}

def review(state):
    fields = ("operation", "before", "after", "revision")
    answer = interrupt({k: state[k] for k in fields})
    return {"approved": answer is True}

def commit(state):
    if not state["approved"]:
        return {"status": "declined"}
    op = state["operation"]
    intent = (state["revision"], state["before"], state["after"])
    if op in receipts:
        return {"status": "saved" if receipts[op] == intent else "conflict"}
    if (slot["revision"], slot["minutes"]) != intent[:2]:
        return {"status": "stale"}
    slot.update(minutes=state["after"], revision=slot["revision"] + 1)
    receipts[op] = intent
    return {"status": "saved"}

builder = StateGraph(Edit)
builder.add_sequence([preview, review, commit])
builder.add_edge(START, "preview")
builder.add_edge("commit", END)
app = builder.compile(checkpointer=InMemorySaver())

def attempt(op, minutes, decision, changed=False):
    config = {"configurable": {"thread_id": op}}
    paused = app.invoke({"operation": op, "after": minutes}, config)
    assert paused["__interrupt__"][0].value["after"] == minutes
    if changed:
        slot.update(minutes=15, revision=slot["revision"]+1)
    final = app.invoke(Command(resume=decision), config)
    print(final["status"], slot["minutes"])
    return final

first = attempt("r1", 30, True)
assert commit(first)["status"] == "saved" and slot["revision"] == 2
attempt("r2", 40, False)
attempt("r3", 45, True, changed=True)
assert list(receipts) == ["r1"]
```

```text
saved 30
declined 30
stale 15
```

## Reading the result

The first proposal changes the slot to thirty minutes. Replaying that operation returns the stored receipt. The decline leaves thirty minutes in place. The third preview also shows thirty, but another edit advances the revision and sets the slot to fifteen. The commit node refuses to overwrite that newer value.

The code assumes a trusted caller, validated positive durations and serialized execution. In a database, combine the revision check and update in one conditional statement. Treat the operation ID as unique within the appropriate account scope and reject a reused ID carrying another payload.

## Interview questions

### Why capture the old value before pausing?

Re-reading it inside the restarting review node could silently change what an earlier approval means. A saved preview fixes the proposal the person saw.

### What if a reviewer edits the proposed duration?

Validate the replacement and produce a new preview with a new operation identity. A previous acceptance should not authorize a changed payload.

### What if the write succeeded but the process stopped before the graph checkpoint?

On resume the commit node may run again. A durable receipt lets the handler recognize the accepted operation and avoid duplicating it.

## Revision

Use the interrupt for the pause, the host for identity and the commit operation for current authorization, revision checks and safe replay.
