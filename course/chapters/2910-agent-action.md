{"id": "agent-action", "p": "ai", "g": "Agentic AI", "title": "Action", "level": "Intermediate", "tags": ["Apply an action once when the reply can be lost", "Foundations"], "prerequisites": "Transactions, retries and structured operations", "related": ["agent-autonomy", "agent-architecture", "idempotency"], "sources": {"Temporal · Activity definition": "https://docs.temporal.io/activity-definition", "Stripe · Idempotent requests": "https://docs.stripe.com/api/idempotent_requests", "LangGraph · Persistence and durable execution": "https://docs.langchain.com/oss/python/langgraph/durable-execution"}, "date": "2027-01-01", "module": "Foundations"}

## Apply an action once when the reply can be lost

A study assistant proposes saving a private revision draft. It sends the request, the notebook saves it and the reply is lost. The assistant has observed a timeout. The notebook has observed a successful write. Retrying with a fresh identifier can leave two copies of the same draft.

An action is a request for an environment transition. Record the intended operation separately from the evidence that it occurred. A proposed action can be rejected before execution. A dispatched action can have an unknown outcome. A receipt can confirm a particular change. Only the final state supports a message such as “draft saved”.

## Identify the logical action

Assign an operation ID when the user authorizes the specific change. Reuse that ID for retries of the same intent. Include the owner in the identity and compare the requested content before returning a saved receipt. Two deliberate saves of identical text can be distinct actions, so text equality alone makes a poor identifier.

For a local database, an operation record and the actual effect can often be committed together. The example treats the draft row itself as the receipt. A uniqueness constraint prevents a second row for the same operation. If an external service performs the write, the local transaction cannot guarantee that service's behavior. Use its supported request identifiers or reconcile uncertain outcomes before retrying.

```dot
"Authorized draft" -> "Stable operation ID"
"Stable operation ID" -> "Atomic insert"
"Atomic insert" -> "Saved receipt"
"Saved receipt" -> "Reply lost"
"Reply lost" -> "Reuse operation ID"
"Reuse operation ID" -> "Read existing receipt"
```

## Worked example

Create an in-memory notebook with a unique key on owner and operation. Simulate a response failure immediately after the transaction commits. Retry the same operation, then try to reuse the identifier with changed content. Finally make an intentional second draft with a new identifier.

## Implementation

Save as `agent-action.py` and run `python agent-action.py` with Python 3.11 or newer.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("""CREATE TABLE drafts(
    id INTEGER PRIMARY KEY, owner TEXT NOT NULL, operation TEXT NOT NULL,
    body TEXT NOT NULL, UNIQUE(owner, operation))""")

def save(owner, operation, body, lose_reply=False):
    if not owner or not operation or not body.strip():
        raise ValueError("missing draft field")
    with db:
        db.execute("""INSERT INTO drafts(owner,operation,body) VALUES(?,?,?)
                    ON CONFLICT(owner,operation) DO NOTHING""",
                   (owner, operation, body))
        row_id, stored = db.execute(
            "SELECT id,body FROM drafts WHERE owner=? AND operation=?",
            (owner, operation)).fetchone()
        if stored != body:
            raise ValueError("different intent")
    if lose_reply:
        raise TimeoutError("unknown outcome")
    return row_id

try:
    save("A", "op7", "Revise queues", True)
except TimeoutError as err:
    print(err)
print("recovered", save("A", "op7", "Revise queues"))
try:
    save("A", "op7", "Revise graphs")
except ValueError as err:
    print(err)
print("new", save("A", "op8", "Revise queues"))
assert db.execute("SELECT count(*) FROM drafts").fetchone()[0] == 2
assert save("B", "op7", "Revise queues") == 3
db.close()
```

```text
unknown outcome
recovered 1
different intent
new 2
```

## Reading the result

The exception occurs outside the transaction block. The original draft is already stored. The retry encounters the uniqueness constraint, reads the existing row and returns ID one. A changed body under the old operation raises an error. A distinct ID creates draft two. The final assertion confirms that another owner has an independent operation namespace.

Here the database is in memory, so its lifetime ends when the process exits. A persistent service needs durable storage. If users can later edit or delete a draft, keep an immutable request record separate from mutable draft contents. Otherwise an ordinary edit could turn a retry into a false conflict or allow a deleted draft to reappear.

## Report outcomes precisely

Track attempted, confirmed and unresolved operations separately. Use a bounded retry policy for transient errors and provide a status view for ambiguous results. A repeated request still costs computation and may consume quota even when it creates no additional effect. Size the deduplication retention period to the longest plausible retry window.

## Interview questions

### Why should the model avoid creating a new ID on every retry?

Each fresh ID names a different logical action to the receiver. The runtime should retain the original ID across retries and restarts.

### Does a successful tool call prove the user's goal is complete?

A service might only acknowledge that work was queued. Determine whether the receipt describes acceptance, completion or a later result that still needs checking.

### How does a read differ from a write in this scenario?

Repeating a read normally avoids duplicating a business effect, although it can return newer data. A write needs explicit replay semantics to prevent duplicated changes.

## Revision

Track intent, dispatch and evidence separately. Use a stable operation identity, reject conflicting reuse and reconcile uncertain outcomes before claiming success.
