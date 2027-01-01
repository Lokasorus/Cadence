{"id": "tool-sandbox", "p": "ai", "g": "Agentic AI", "title": "Sandboxing", "level": "Advanced", "tags": ["Limit what a reporting tool can read and consume", "Tools"], "prerequisites": "Resource limits, SQLite and tool permissions", "related": ["tool-permissions", "tool-timeouts", "ai-docker"], "sources": {"Docker · Running containers": "https://docs.docker.com/engine/containers/run/", "SQLite · Query-only mode": "https://www.sqlite.org/pragma.html#pragma_query_only", "Python · SQLite progress handler": "https://docs.python.org/3/library/sqlite3.html#sqlite3.Connection.set_progress_handler"}, "date": "2027-01-01", "module": "Tools"}

## Limit what a reporting tool can read and consume

A student asks for statistics about completed lessons. The assistant needs topic labels and durations. The underlying application also stores journal text, account information and unrelated work. Giving the reporting operation a copy of the entire application database would create unnecessary exposure even if its intended query is harmless.

Sandboxing constrains the resources available to a computation. A practical design can combine a narrow input projection, a restricted operation set, a disposable workspace, resource quotas and a separate execution environment. Different layers address different risks. A row limit bounds returned data, but a query might still do a great deal of work before producing its first row.

## Choose a boundary for the actual workload

This exercise runs a trusted report implementation over a small temporary database. A trusted host selects only the allowed columns and records. The tool accepts a report name from a fixed registry. It does not accept user-supplied SQL or arbitrary programs. SQLite query-only mode adds protection against accidental writes on the reporting connection.

A progress handler can interrupt a query after a number of virtual machine instruction intervals. That count is an approximate work budget. It is neither a wall-clock deadline nor a memory limit. For untrusted workloads, use a separately managed execution environment with appropriate operating-system isolation and explicit access limits. A Python function in the same process is only an application-level restriction.

```dot
"Authorized study rows" -> "Minimal projection"
"Minimal projection" -> "Temporary SQLite copy"
"Temporary SQLite copy" -> "Fixed reports"
"Fixed reports" -> "Work budget"
"Work budget" -> "Bounded output"
"Work budget" -> "Stop and close"
```

## Worked example

Create a private source list containing a journal field and two owners. Build a reporting copy for one owner with only topic and minutes. Expose totals and a deliberately expensive test report. Interrupt the expensive computation, verify that the connection rejects an accidental edit, and close the copy even when an operation fails.

## Implementation

Save as `tool-sandbox.py` and run `python tool-sandbox.py` with Python 3.11 or newer.

```python
import sqlite3
from contextlib import closing

source = [("A", "trees", 15, "private note"),
          ("A", "graphs", 10, "personal draft"),
          ("B", "graphs", 80, "different owner")]
reports = {
    "totals": "SELECT topic,sum(minutes) FROM study GROUP BY topic ORDER BY topic",
    "budget_test": """WITH RECURSIVE seq(x) AS (
        VALUES(1) UNION ALL SELECT x+1 FROM seq WHERE x<10000)
        SELECT sum(x) FROM seq"""
}

def project(owner):
    return [(topic, minutes) for who, topic, minutes, _ in source if who == owner]

def run(rows, name, ticks=100):
    if name not in reports:
        raise ValueError("unknown report")
    with closing(sqlite3.connect(":memory:")) as db:
        db.execute("CREATE TABLE study(topic TEXT, minutes INTEGER)")
        db.executemany("INSERT INTO study VALUES(?,?)", rows)
        db.commit()
        db.execute("PRAGMA query_only=ON")
        assert db.execute("PRAGMA query_only").fetchone() == (1,)
        try:
            db.execute("UPDATE study SET minutes=0")
        except sqlite3.OperationalError as error:
            assert error.sqlite_errorcode == sqlite3.SQLITE_READONLY
        else:
            raise AssertionError("expected read-only connection")

        def stop():
            nonlocal ticks
            ticks -= 1
            return int(ticks <= 0)

        db.set_progress_handler(stop, 100)
        try:
            return db.execute(reports[name]).fetchmany(10)
        except sqlite3.OperationalError as error:
            if error.sqlite_errorcode == sqlite3.SQLITE_INTERRUPT:
                return "work limit"
            raise

rows = project("A")
assert rows == [("trees", 15), ("graphs", 10)]
print(run(rows, "totals"))
print(run(rows, "budget_test", 2))
assert run(project("B"), "totals") == [("graphs", 80)]
```

```text
[('graphs', 10), ('trees', 15)]
work limit
```

## Reading the result

The reporting table contains two columns and two rows for A. Its grouped results exclude B's eighty minutes. The update fails with the expected read-only status. The recursive fixture triggers the progress callback twice and is interrupted before producing a misleading partial total. Closing the in-memory connection discards its database.

The host and report code share a Python process in this demonstration. The source list is still accessible to trusted application code. For actual process isolation, send only the projection to a separate worker, limit CPU and memory, disable unnecessary connectivity and avoid granting access to unrelated files. Independently validate returned records before displaying them.

## Interview questions

### Why restrict the input if the output is already limited?

A single returned value can still summarize data that the reader was never entitled to inspect. Reduce the accessible data before computing the report.

### Does query-only mode enforce a time budget?

It restricts database changes. A large read can still sort or aggregate many rows. Use a work limit and an external deadline appropriate to the workload.

### What should happen when a computation is interrupted?

Discard incomplete totals, release the workspace and report the limit. Offer a narrower time window or a precomputed aggregate if the request remains useful.

## Revision

Minimize input, allow only intended operations, bound work and output separately and dispose of temporary state. Match the strength of isolation to the code being executed.
