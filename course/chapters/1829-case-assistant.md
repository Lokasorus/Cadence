{"id": "case-assistant", "p": "system", "g": "Case studies", "title": "AI assistant", "level": "Advanced", "tags": ["Separate a study assistant's proposal from permission to act", "Case studies"], "prerequisites": "Queues, permissions, model inference and idempotent commands", "related": ["hld-auth", "hld-outbox", "hld-delivery"], "sources": {"Anthropic · Building effective agents": "https://www.anthropic.com/engineering/building-effective-agents", "OpenTelemetry · Observability primer": "https://opentelemetry.io/docs/concepts/observability-primer/", "OWASP · Authorization": "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html"}, "date": "2027-01-01"}

## Separate a study assistant's proposal from permission to act

A learner asks a study assistant to summarize overdue tasks and move one deadline. The summary is read-only. Updating a due date changes user data, may affect reminders and can become stale while the learner reviews the proposal. A language model can help interpret the request, but it cannot establish which account owns the task or whether a previous approval still applies.

This hypothetical design supports answers about a user's own workspace and one narrow action, changing a due date after explicit approval. It has no general command execution or unrestricted external tools. A local fixture supplies structured proposals in the program. The deterministic authorization and update component is real. Model quality and hosted inference are separate evaluations.

```dot
"User request" -> "Model suggestion"
"Model suggestion" -> "Immediate write"
"Immediate write" -> "Unexpected schedule change"
```

## Bind approval to the exact proposed change

`POST /turns` authenticates the user, checks quotas and records `turn(id,user,request,state)`. Retrieve only permitted context, mark retrieved content as data and ask the model for an answer or a supported typed proposal. Validate required fields, date format, target and current ownership. The assistant presents the old date, new date and affected task. Store `proposal(id,user,task,baseRevision,newDate,expires,status)` in trusted storage.

`POST /proposals/P/approve` requires a separate authenticated user action. Resolve the original stored proposal instead of accepting replacement arguments. Check expiration, current authorization, cancellation and the task's revision inside the transaction. Record the applied result and update the task together. If a competing edit changed the revision, show the new state and request fresh approval. `GET /turns/T` can recover the confirmed outcome after disconnection.

Stream generated text independently from the action result. Only the executor's durable receipt may support a claim that a deadline changed. Bound the number of model calls and tool attempts. Stop on cancellation before commitment and explain when cancellation arrives after a completed change.

```dot
"Scoped task reader" -> "Model proposal"
"Model proposal" -> "Validate and store"
"Validate and store" -> "User review"
"User review" -> "Check ownership and revision"
"Check ownership and revision" -> "Atomic task and receipt"
"Check ownership and revision" -> "Refresh stale proposal"
```

## Worked example

At 100 turns/s peak, 1,500 input and 250 output tokens per turn imply 150,000 input and 25,000 generated tokens/s. At eight seconds average residence, about 800 turns may be active. A 2 KB streamed response per turn is 200 KB/s before framing. Keeping 100,000 sanitized 500-byte receipts per day requires 50 MB/day. Raw conversation retention would change the privacy and cost profile.

The code assumes an authenticated principal and two server-stored proposals based on the same task revision. It checks ownership, exact approval identity, repeated delivery and conflicting edits. The SQLite database is disposable and contains invented tasks only.

## Implementation

Save as `case-assistant.py` and run `python case-assistant.py` with Python 3.11 or newer.

```python
import sqlite3
from datetime import date

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE task(id INT PRIMARY KEY, owner TEXT, due TEXT, rev INT);
CREATE TABLE proposal(id TEXT PRIMARY KEY, owner TEXT, task INT,
                      base INT, due TEXT, expiry INT, state TEXT);
INSERT INTO task VALUES(7,'u','2027-01-04',3);
""")

def propose(key, user, target, due):
    day = date.fromisoformat(due).isoformat()
    with db:
        return db.execute("""INSERT INTO proposal
          SELECT ?,owner,id,rev,?,60,'pending' FROM task WHERE id=? AND owner=?""",
          (key, day, target, user)).rowcount

def approve(user, key, now):
    with db:
        db.execute("BEGIN IMMEDIATE")
        row = db.execute("""SELECT task,base,due,expiry,state FROM proposal
                         WHERE id=? AND owner=?""", (key, user)).fetchone()
        if not row:
            return "unavailable"
        target, base, due, expiry, state = row
        if state != "pending":
            return state
        if now >= expiry:
            return "expired"
        changed = db.execute("""UPDATE task SET due=?,rev=rev+1
            WHERE id=? AND owner=? AND rev=?""", (due, target, user, base)).rowcount
        result = "applied" if changed else "refresh"
        db.execute("UPDATE proposal SET state=? WHERE id=?", (result, key))
        return result

assert propose("a", "u", 7, "2027-01-05") == 1
assert propose("b", "u", 7, "2027-01-06") == 1
print(approve("other", "a", 10), approve("u", "a", 11))
print(approve("u", "a", 12), approve("u", "b", 13))
assert db.execute("SELECT due,rev FROM task").fetchone() == ("2027-01-05", 4)
```

```text
unavailable applied
applied refresh
```

## Reading the result

The other user gets no proposal. The first approval changes the task. Repeating it returns its stored result without another update. The competing proposal cannot overwrite revision four. Indexed decisions take roughly logarithmic database work. Model inference usually dominates elapsed time, so avoid holding a transaction while the model generates text or the user decides.

Track correct task selection, stale proposals, unauthorized decisions, tool completion and cost per resolved request. Keep personal content out of diagnostic logs and expire abandoned proposals. A direct date picker may be more reliable and cheaper for an isolated edit. The assistant earns its cost when it helps the user understand several related tasks first.

## Interview questions

### Why not rely on the model to ask for permission in prose?

A generated sentence is not an authenticated approval receipt. Enforce the decision at the executor using trusted stored arguments.

### What if the application loses the response after updating the deadline?

Read the proposal status under the same account. The stored result identifies whether the mutation already committed.

### How would you evaluate this beyond answer fluency?

Use labeled scenarios with stale revisions, cancellation, missing permissions and retries. Measure correct abstention, exact final state, unnecessary tool use and disclosure of private data.

## Revision

Let the model suggest a bounded action. Verify ownership, bind explicit approval to immutable inputs and report only the executor's durable outcome.
