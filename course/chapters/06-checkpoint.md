{"id": "checkpoint", "p": "ai", "g": "Agentic AI", "title": "Checkpoints, approval and safe resumption", "level": "Advanced", "tags": ["LangGraph", "agents", "tool calling", "persistence"], "prerequisites": "State machines and SQLite transactions", "related": ["idempotency", "attention"], "sources": {"LangGraph · Persistence": "https://docs.langchain.com/oss/python/langgraph/persistence", "AWS · Client tokens": "https://docs.aws.amazon.com/AmazonECS/latest/developerguide/ECS_Idempotency.html"}, "date": "2026-12-31", "requires": ["idempotency"]}

## Where should a stopped agent continue?

A study assistant proposes a review task and asks you to confirm it. You approve. The planner creates the task, but the assistant process dies before displaying the result. Should restarting the app ask for approval again, create a second task or report the first result?

A **checkpoint** stores enough durable state to identify the next valid operation. A transcript that says “yes” lacks the identity of the proposal, the user who approved it and the tool request that was sent. An agent needs explicit state even when a model can summarize the conversation well.

## Separate the decisions

The model may suggest a title. Ordinary application code validates its shape and length and decides what operations are allowed. The user approves an exact proposal. A worker executes only an approved action through a narrowly scoped tool. A result receipt lets a later worker recognize a previous success.



```dot
"Proposal" -> "Pending review"
 "Pending review" -> {"Cancelled" "Approved"}
 "Approved" -> "Submit stable ID" -> "Durable receipt"
 "Durable receipt" -> "Done"
 "Durable receipt" -> "Crash before checkpoint" -> "Approved"
```



A conversation thread can contain many proposals. Giving all of them the thread ID as the tool key would merge unrelated requests. Generate a separate action ID per proposal, bind it to its owner and keep the approved arguments immutable. Editing the proposal creates a fresh version requiring another decision.

## Worked example

At time 0 the agent writes action 17 for “Review SQL”. After confirmation, the state changes from pending to approved. The planner records task 1 under action 17. Now inject a crash before the checkpoint reaches done. The next worker sees approved, calls the tool with action 17 again and receives task 1. It can finally record done.

|Checkpoint|Tool receipt|Safe next action|
|---|---|---|
|pending|Absent|Wait for review|
|approved|Absent|Submit with saved ID|
|approved|Present|Recover the original result|
|done|Present|Return saved result|

The central ambiguity lives in the two approved rows. The worker does not need to distinguish them if the tool honors the same intent ID.

## Implementation

Save as `resume.py` and run `python resume.py`. This is an executable state machine using Python's standard library. The model proposal is fixed for reproducibility. Two SQLite files stand in for independently committing services. Closing and reopening connections makes the recovery test independent of process memory.

```python
import sqlite3
from contextlib import contextmanager
from tempfile import TemporaryDirectory
from pathlib import Path

@contextmanager
def connect(path):
    db = sqlite3.connect(path)
    try:
        with db:
            yield db
    finally:
        db.close()

def approve(state, owner, action, shown):
    with connect(state) as db:
        changed = db.execute("""
          UPDATE run SET stage='approved'
          WHERE owner=? AND id=? AND title=? AND stage='pending'
        """, (owner, action, shown)).rowcount
        if changed != 1:
            raise PermissionError("stale or unauthorized proposal")

def resume(state, tools, owner, action, crash=False):
    with connect(state) as db:
        row = db.execute("SELECT stage,title,result FROM run WHERE owner=? AND id=?",
                         (owner, action)).fetchone()
    if not row or row[0] not in ("approved", "done"):
        raise PermissionError("approval required")
    stage, title, result = row
    if stage == "done":
        return result
    with connect(tools) as db:
        db.execute("""INSERT INTO task(owner,action,title) VALUES(?,?,?)
                      ON CONFLICT(owner,action) DO NOTHING""", (owner,action,title))
        result, saved = db.execute(
            "SELECT id,title FROM task WHERE owner=? AND action=?",
            (owner, action)).fetchone()
        if saved != title:
            raise ValueError("intent mismatch")
    if crash:
        raise RuntimeError("interrupted after tool commit")
    with connect(state) as db:
        db.execute("""UPDATE run SET stage='done', result=?
                      WHERE owner=? AND id=? AND stage='approved'""",
                   (result,owner,action))
    return result

with TemporaryDirectory() as folder:
    state, tools = Path(folder)/"runs.db", Path(folder)/"planner.db"
    with connect(state) as db:
        db.executescript("""
          CREATE TABLE run(id INTEGER PRIMARY KEY, owner TEXT, title TEXT,
                           stage TEXT, result INTEGER);
          INSERT INTO run VALUES(17,'Ada','Review SQL','pending',NULL);
        """)
    with connect(tools) as db:
        db.execute("""CREATE TABLE task(id INTEGER PRIMARY KEY, owner TEXT,
                       action INTEGER, title TEXT, UNIQUE(owner,action))""")
    try:
        resume(state,tools,"Ada",17)
    except PermissionError:
        print("Waiting for approval")
    else:
        raise AssertionError("ran before approval")
    approve(state,"Ada",17,"Review SQL")
    try:
        resume(state,tools,"Ada",17,crash=True)
    except RuntimeError:
        print("Interrupted")
    assert resume(state,tools,"Ada",17) == 1
    assert resume(state,tools,"Ada",17) == 1
    with connect(tools) as db:
        print("Tasks:",db.execute("SELECT count(*) FROM task").fetchone()[0])
```

```text
Waiting for approval
Interrupted
Tasks: 1
```

## Mapping this to LangGraph

A graph checkpointer stores successive snapshots scoped by thread. A separate store can hold information shared across conversations. Keep a pending approval with its specific run. A preference such as “use short sessions” may belong in cross-thread memory. Treating an earlier confirmation as a durable preference would silently authorize future writes.

Use a persistent backend for restart recovery. An in-memory checkpointer is useful while testing a graph in one process. Persist the chosen tool name and normalized arguments before the effect. If planning is repeated after a crash, a nondeterministic model can propose different arguments. Replay the approved record instead.

## Deployment trade-offs

The demo assumes the service supplies the authenticated owner and never edits an approved record. A production service must enforce those boundaries, check current permissions, expire old approvals and define cancellation behavior. A cancellation after dispatch may need a compensating action. Rewinding an agent checkpoint alone cannot undo an external write.

The unique index turns the effect into one insert or a lookup. B-tree operations typically take O(log n) for n receipts. The worker uses constant application memory for this bounded proposal. Saving a complete, growing transcript on every step instead can accumulate quadratic storage over a long thread. Store references to large immutable inputs and record enough version information to reproduce the decision.

## Interview questions

### Can a checkpointer guarantee one email?

Only the receiving system can settle whether it sent an email when the acknowledgement disappears. Use a provider with a stable deduplication contract or reconcile the operation before retrying. If neither exists, surface an uncertain outcome.

### What should you measure?

Count attempted tool calls separately from unique effects. Record recovery latency, pending approvals by age and duplicate receipts. A final-answer evaluation can miss a second unwanted task.

### How would you test a new model?

Replay fixed proposals and verify that invalid arguments, changed titles, rejected proposals and wrong owners cannot reach the tool. Inject failure before dispatch, after effect commit and after final checkpoint. Compare durable effects along with the user's final response.

## Revision

Thread identity locates conversation state. Action identity locates intent. Approval binds the intent to exact arguments. A durable receipt makes repeated delivery safe even when the checkpoint lags behind the external service.
