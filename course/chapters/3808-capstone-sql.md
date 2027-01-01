{"id": "capstone-sql", "p": "ai", "g": "Agentic AI", "title": "Read-only SQL", "level": "Advanced", "tags": ["Answer analytics questions through a read-only query catalogue", "Projects"], "prerequisites": "SQLite permissions, parameter binding and query cost", "related": ["tool-sandbox", "agentprod-permissions", "agentprod-limits"], "sources": {"Python · SQLite interface": "https://docs.python.org/3/library/sqlite3.html", "SQLite · Query-only mode": "https://www.sqlite.org/pragma.html#pragma_query_only", "Python · SQLite progress handler": "https://docs.python.org/3/library/sqlite3.html#sqlite3.Connection.set_progress_handler"}, "date": "2027-01-01", "module": "Projects"}

## Answer analytics questions through a read-only query catalogue

A student asks which topics consumed the most study time. A general language model can interpret the request but should not need database administrator privileges. Build an assistant that selects an approved report and binds a small set of typed parameters. The database component owns the SQL, tenant scope and returned columns.

This project supports two reports. The first totals minutes by topic. The second counts recorded sessions for an exact topic. An unfamiliar request leads to clarification. The controller supplies the authenticated user separately, so a generated plan cannot switch accounts. A result renderer labels the units and can cite the report version.

## Layer the restrictions

Open an existing database using a read-only connection and enable SQLite's query-only mode. Keep SQL templates in reviewed code. Bind data with placeholders. Apply row limits and a virtual-machine progress handler to reduce the impact of unexpectedly expensive scans. A result limit alone cannot bound the cost of an aggregation that must inspect many rows.

The fixture builds a temporary database using a separate setup connection. The reporting component receives only the path to the completed database and reopens it read-only. It never accepts arbitrary SQL text.

```dot
"question" -> "select known report"
"select known report" -> "validate parameters"
"trusted user" -> "bind fixed query"
"validate parameters" -> "bind fixed query"
"bind fixed query" -> "read-only SQLite"
"read-only SQLite" -> "bounded answer"
```

## Worked example

Two learners have overlapping topics. One has much larger totals and must remain absent from the other's report. A topic containing an apostrophe verifies ordinary parameter handling. The final test checks that the reporting connection refuses a write to the temporary fixture.

## Implementation

Save as `capstone-sql.py` and run `python capstone-sql.py` with Python 3.11 or newer.

```python
import sqlite3
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory

def report(db, user, plan):
    if plan == {"report":"minutes"}:
        sql = ("SELECT topic, SUM(minutes) AS total FROM sessions "
               "WHERE owner=? GROUP BY topic ORDER BY total DESC, topic LIMIT 5")
        args = (user,)
    elif (set(plan) == {"report","topic"} and plan["report"] == "count"
          and type(plan["topic"]) is str and 1 <= len(plan["topic"]) <= 60):
        sql = "SELECT COUNT(*) FROM sessions WHERE owner=? AND topic=?"
        args = (user, plan["topic"])
    else:
        raise ValueError("unsupported report")
    remaining = 100
    def tick():
        nonlocal remaining
        remaining -= 1
        return int(remaining <= 0)
    db.set_progress_handler(tick, 100)
    try:
        return db.execute(sql, args).fetchall()
    finally:
        db.set_progress_handler(None, 0)

with TemporaryDirectory() as folder:
    path = Path(folder) / "sessions.db"
    with closing(sqlite3.connect(path)) as db, db:
        db.execute("CREATE TABLE sessions(owner TEXT, topic TEXT, minutes INT)")
        db.executemany("INSERT INTO sessions VALUES(?,?,?)", [
            ("A","trees",15), ("A","trees",10), ("B","trees",400),
            ("A","Dijkstra's algorithm",20)])
    with closing(sqlite3.connect(path.as_uri()+"?mode=ro", uri=True)) as db:
        db.execute("PRAGMA query_only=ON")
        rows = report(db, "A", {"report":"minutes"})
        assert rows[0] == ("trees",25)
        print(rows)
        print(report(db, "A", {"report":"count","topic":"Dijkstra's algorithm"}))
        try:
            report(db, "A", {"report":"minutes","owner":"B"})
        except ValueError as e:
            print(e)
        else:
            raise AssertionError()
        try:
            db.execute("INSERT INTO sessions VALUES('A','test',1)")
        except sqlite3.OperationalError:
            print("write refused")
        else:
            raise AssertionError()
```

```text
[('trees', 25), ("Dijkstra's algorithm", 20)]
[(1,)]
unsupported report
write refused
```

## Reading the result

The first result sums fifteen and ten minutes. The other learner's four hundred minutes never enter the aggregation. Explicit shape validation rejects an extra owner field. The progress callback applies during statement processing and is removed in a finally block so the next query starts with a fresh allowance.

An index on owner and topic helps narrow the scan. The callback counts approximate instruction intervals, so add a separate deadline for lock waits and I/O. Treat interruption as incomplete work. Abandon the answer or request a narrower report instead of presenting a truncated total as complete.

## Interview questions

### Why avoid generating table names from the prompt?

Placeholders bind values. Identifiers affect query structure and should be selected from a trusted catalogue.

### Does read-only access protect confidentiality?

It limits modification. Queries can still disclose sensitive rows, so scope, projection and access control remain necessary.

### How would you extend the catalogue safely?

Add a reviewed template, parameter schema, cost tests, cross-user fixtures and a renderer that accurately describes units and exclusions.

## Revision

Keep model choices narrow, bind the authenticated scope outside the plan and enforce both read-only access and query budgets.
