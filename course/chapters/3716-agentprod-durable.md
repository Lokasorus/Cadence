{"id": "agentprod-durable", "p": "ai", "g": "Agentic AI", "title": "Durable execution", "level": "Advanced", "tags": ["Persist a resumable workflow and its outgoing work together", "Production"], "prerequisites": "Database transactions and restart recovery", "related": ["lg-durable", "agentprod-determinism", "agentprod-recovery"], "sources": {"LangGraph · Persistence and durable execution": "https://docs.langchain.com/oss/python/langgraph/durable-execution", "Temporal · Workflow definition": "https://docs.temporal.io/workflow-definition", "Microservices.io · Transactional outbox": "https://microservices.io/patterns/data/transactional-outbox.html"}, "date": "2027-01-01", "module": "Production"}

## Persist a resumable workflow and its outgoing work together

An agent finishes composing a review sheet and needs a renderer to build a preview. A crash after recording “ready” but before sending the job leaves a permanently stalled sheet. Sending the job first creates the opposite risk, where the renderer sees work that was never committed.

A transactional outbox stores the new workflow state and a durable description of the outgoing job in one database transaction. A separate dispatcher scans undelivered rows. After restart it reconstructs the work from the database instead of relying on a lost in-memory queue.

## Define the remaining failure window

Delivery and acknowledgment are separate steps. A dispatcher can successfully deliver a job and crash before marking its row sent. The outbox guarantees that a committed transition has a corresponding intent. The consumer still needs duplicate handling or another reconciliation mechanism.

Record enough information to resume the same version of the job. A mutable filename alone can point to changed content after recovery. Use an immutable artifact reference, schema version and operation key.

```dot
"draft" -> "transaction"
"transaction" -> "ready state"
"transaction" -> "outbox row"
"outbox row" -> "dispatcher after restart"
"dispatcher after restart" -> "renderer receipt"
"renderer receipt" -> "mark delivered"
```

## Worked example

A temporary SQLite file holds the workflow and outbox. A forced exception demonstrates rollback. Next we commit, close the connection and reopen it as a restarted dispatcher. A simulated lost acknowledgment causes two deliveries to a renderer that stores one result per job key.

## Implementation

Save as `agentprod-durable.py` and run `python agentprod-durable.py` with Python 3.11 or newer.

```python
import sqlite3
from pathlib import Path
from tempfile import TemporaryDirectory
from contextlib import closing

def prepare(db, fail=False):
    with db:
        changed = db.execute("UPDATE sheet SET state='ready' "
                             "WHERE id=1 AND state='draft'")
        if changed.rowcount != 1:
            return
        if fail:
            raise RuntimeError("interrupted")
        db.execute("INSERT INTO jobs VALUES('render-1-v2','sheet-v2',0)")

def dispatch(db, sink, lose_ack):
    rows = db.execute("SELECT id,ref FROM jobs WHERE sent=0").fetchall()
    for key, ref in rows:
        sink.setdefault(key, "preview of " + ref)
        if lose_ack:
            continue
        with db:
            db.execute("UPDATE jobs SET sent=1 WHERE id=?", (key,))
    return len(rows)

with TemporaryDirectory() as folder:
    path = Path(folder) / "run.db"
    with closing(sqlite3.connect(path)) as db:
        db.executescript("""
          CREATE TABLE sheet(id INTEGER PRIMARY KEY, state TEXT);
          INSERT INTO sheet VALUES(1,'draft');
          CREATE TABLE jobs(id TEXT PRIMARY KEY, ref TEXT, sent INT);
        """)
        try:
            prepare(db, True)
        except RuntimeError:
            pass
        assert db.execute("SELECT state FROM sheet").fetchone() == ("draft",)
        prepare(db)
    sink = {}
    with closing(sqlite3.connect(path)) as db:
        counts = [dispatch(db, sink, lost) for lost in [True,False,False]]
        assert counts == [1,1,0] and len(sink) == 1
        print(counts, sink)
```

```text
[1, 1, 0] {'render-1-v2': 'preview of sheet-v2'}
```

## Reading the result

The failed preparation leaves the sheet editable. After a successful commit the next connection discovers one pending job. The first delivery produces the preview but retains the pending row. The second finds the same result and records acknowledgment. The third scan has nothing left to send.

The sink is an in-memory stand-in for an independent consumer that survives the dispatcher restart. A production renderer must retain its own durable receipts. Use a pending-row index, short claims for competing dispatchers and bounded backoff. Monitor oldest undelivered age so a broken renderer cannot quietly accumulate permanent backlog.

## Interview questions

### Why store the job inside the workflow transaction?

It removes the interval where the database reports a committed transition but no dispatch intent exists.

### Does this make all external operations exactly once?

No. Redelivery remains possible. The receiving system needs its own atomic handling of duplicate operation keys.

### What if rendering permanently fails?

Record a terminal failure or review state, preserve the original artifact and expose a controlled retry path. Repeatedly claiming the same bad row can starve other jobs.

## Revision

Persist the transition and outgoing intent atomically. Restart from durable rows and assume delivery can repeat.
