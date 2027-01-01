{"id": "mem-persistence", "p": "ai", "g": "Agentic AI", "title": "Persistence", "level": "Intermediate", "tags": ["Restore a committed task after the process exits", "Memory"], "prerequisites": "SQLite transactions, checkpoints and state revisions", "related": ["mem-state", "checkpoint", "agent-action"], "sources": {"LangGraph · Persistence": "https://docs.langchain.com/oss/python/langgraph/persistence", "LangGraph · Persistence and durable execution": "https://docs.langchain.com/oss/python/langgraph/durable-execution", "Python · SQLite progress handler": "https://docs.python.org/3/library/sqlite3.html#sqlite3.Connection.set_progress_handler"}, "date": "2027-01-01", "module": "Memory"}

## Restore a committed task after the process exits

A study planner reads the syllabus, extracts a topic list and begins assembling a schedule. The process exits after the first two steps. If the topic list existed only in a Python object, the next run must repeat the work. Persistence lets a new process load a known state and continue from a defined boundary.

A checkpoint records a coherent snapshot of a computation. It should identify the owner, thread, state format, application revision and next step. A record that stores the data but omits where to resume can cause completed operations to run again. A record that stores the cursor separately can advance the cursor without the evidence that justified it.

## Commit the cursor and data together

For a small application, one database row can hold the serialized state and resume position. Write both under the same transaction. A revision check prevents an old worker from replacing a newer snapshot. A format version lets the reader distinguish schema changes from ordinary task updates.

The example uses JSON to encode a bounded list of topic names and an explicit next step. On recovery, check the schema version before interpreting fields. A real application should also validate data types, maximum sizes and allowed transitions. Avoid storing provider credentials, open connections or nonportable runtime objects in a checkpoint.

```dot
"Current task" -> "Serialize facts and cursor"
"Serialize facts and cursor" -> "Conditional transaction"
"Conditional transaction" -> "Committed snapshot"
"Conditional transaction" -> "Rollback on failure"
"Committed snapshot" -> "Reopen database"
"Reopen database" -> "Resume next step"
```

## Worked example

Persist the extracted topic list and close the database connection. Reopen it and simulate a failure after updating the row but before the transaction commits. A third connection should still find the earlier cursor. Commit a successful update and demonstrate rejection of a stale writer.

## Implementation

Save as `mem-persistence.py` and run `python mem-persistence.py` with Python 3.11 or newer.

```python
import json
import sqlite3
import tempfile
from contextlib import closing
from pathlib import Path

def load(db, owner, thread):
    row = db.execute("SELECT rev,body FROM snapshots WHERE owner=? AND thread=?",
                     (owner, thread)).fetchone()
    if not row:
        return None
    value = json.loads(row[1])
    if value["format"] != 1:
        raise ValueError("migration required")
    return row[0], value

def save(db, expected, step, topics, interrupt=False):
    body = json.dumps({"format": 1, "next": step, "topics": topics})
    with db:
        changed = db.execute("""UPDATE snapshots SET rev=rev+1,body=?
            WHERE owner=? AND thread=? AND rev=?""", (body, "A", "t1", expected))
        if changed.rowcount != 1:
            raise ValueError("stale snapshot")
        if interrupt:
            raise RuntimeError("interrupted before commit")

with tempfile.TemporaryDirectory() as folder:
    path = Path(folder) / "resume.db"
    with closing(sqlite3.connect(path)) as db:
        db.execute("""CREATE TABLE snapshots(owner TEXT,thread TEXT,rev INTEGER,
                    body TEXT,PRIMARY KEY(owner,thread))""")
        db.execute("INSERT INTO snapshots VALUES('A','t1',0,NULL)")
        save(db, 0, "schedule", ["graphs", "trees"])
    with closing(sqlite3.connect(path)) as db:
        revision, state = load(db, "A", "t1")
        try:
            save(db, revision, "done", state["topics"], True)
        except RuntimeError:
            print("rolled back")
    with closing(sqlite3.connect(path)) as db:
        revision, state = load(db, "A", "t1")
        print(revision, state["next"], state["topics"])
        save(db, revision, "done", state["topics"])
        try:
            save(db, revision, "schedule", [])
        except ValueError as error:
            print(error)
        assert load(db, "A", "t1")[0] == 2
        assert load(db, "B", "t1") is None
```

```text
rolled back
1 schedule ['graphs', 'trees']
stale snapshot
```

## Reading the result

The first transaction creates the usable state at revision one. The exception inside the second transaction rolls back the attempted change. The reopened connection therefore reads the original topic list and the schedule cursor. The successful write advances to revision two. A later writer still expecting revision one changes no rows.

This exercise uses multiple connections to a real temporary file and injects a Python exception. It does not simulate a power failure or test disk durability under hardware faults. SQLite connection context management handles commit and rollback, while the closing context ensures the file handle is released before temporary directory cleanup.

## Coordinate external effects

If the next step sends an operation to another service, a committed checkpoint cannot by itself tell whether that remote operation succeeded. Persist an operation identity, reconcile its receipt on resume and use the service's replay contract. Checkpoint frequency trades serialization and storage costs against work lost between recovery points.

## Interview questions

### What is the difference between a schema version and a revision?

A schema version describes how to interpret the record. A revision orders updates to one task. Many ordinary updates can share the same schema.

### Why use a conditional update?

It makes the revision check part of the write. A stale worker cannot overwrite a newer checkpoint after observing an earlier value.

### What should happen when recovery encounters an unsupported format?

Stop before invoking tools, preserve the record and apply a tested migration or compatible reader. Guessing the cursor can repeat an effect.

## Revision

Persist facts and resume position atomically. Validate the format, protect revisions and reconcile external effects separately from local recovery.
