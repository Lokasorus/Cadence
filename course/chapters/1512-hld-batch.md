{"id": "hld-batch", "p": "system", "g": "Messaging", "title": "Batch processing", "level": "Intermediate", "tags": ["Publish a complete daily report even when a task fails", "Messaging"], "prerequisites": "Files, grouping and atomic commits", "related": ["hld-stream", "hld-queues"], "sources": {"Apache Beam · Programming guide": "https://beam.apache.org/documentation/programming-guide/", "sqlite3 — DB-API 2.0 interface for SQLite databases — Python 3.15.3 documentation": "https://docs.python.org/3/library/sqlite3.html"}, "date": "2027-01-01"}

## Publish a complete daily report even when a task fails

A registrar publishes attendance totals at dawn. Reading the live uploads directory while files arrive makes repeated runs disagree. Writing each class total directly to the visible report exposes a mixture of yesterday and today when a task crashes. A batch job needs two boundaries, one that fixes the input and another that makes a complete output visible.

A bounded collection has a finite membership for a given run. A manifest is an immutable list of the exact object versions and partitions that belong to it. A map stage parses each file and emits contributions. A combine stage can reduce repeated keys locally. A shuffle groups contributions by destination key. A reduce stage produces final totals. A distributed engine can run many file tasks concurrently as long as retries do not multiply results.

```dot
"Changing folder" -> "Worker A"
"Changing folder" -> "Worker B"
"Worker A" -> "Visible report"
"Worker B" -> "Crash halfway"
```

## Make retries replace a stable piece of work

`POST /reports` selects a date, input manifest and transformation version. The coordinator assigns a run ID. Stage `partial(run,part,class,total)` with a unique key and keep `finished(run,part)` even for empty partitions. A retry replaces the part in a transaction. The publisher checks that every expected partition finished before moving `current(date,run)`. Freeze a run after publication. Use a compare-and-set against the previous pointer if multiple coordinators can publish.

`GET /reports/{date}` resolves the run once for a consistent read. Object stores can use immutable output objects and a strongly consistent manifest pointer. Readers should avoid listing arbitrary attempt directories. A late file requires a new manifest and a deliberate correction run. Specify time zone, duplicate upload rules and cutoff before choosing a cluster size.

```dot
"Frozen manifest" -> "Part A"
"Frozen manifest" -> "Part B"
"Part A" -> "Stage by run"
"Part B" -> "Stage by run"
"Stage by run" -> "Check all parts"
"Check all parts" -> "Switch reader pointer"
```

## Worked example

Assume 120 million 200-byte rows per night, or 24 GB input. A 20-minute deadline demands at least 20 MB/s aggregate reads even before shuffle and retries. Four workers sustaining 8 MB/s each read the input in 750 seconds under ideal balance. A single 12 GB skewed partition at 8 MB/s already takes 1,500 seconds. Averages hide the straggler.

The example fixes three parts, including one empty file, for a single immutable run. An interrupted stage rolls back. The prior report stays visible until the empty part has also completed.

## Implementation

Save as `hld-batch.py` and run `python hld-batch.py` with Python 3.11 or newer.

```python
from collections import Counter
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE part(file TEXT, course TEXT, n INTEGER, PRIMARY KEY(file,course));
CREATE TABLE done(file TEXT PRIMARY KEY);
CREATE TABLE active(name TEXT);
INSERT INTO active VALUES('old');
""")
manifest = {"p1": ("CS", "OS", "CS"), "p2": ("OS",), "p3": ()}

def stage(file, crash=False):
    totals = Counter(manifest[file])
    with db:
        db.execute("DELETE FROM part WHERE file=?", (file,))
        db.executemany("INSERT INTO part VALUES(?,?,?)",
                       [(file, k, v) for k, v in totals.items()])
        if crash:
            raise RuntimeError("interrupted")
        db.execute("INSERT OR IGNORE INTO done VALUES(?)", (file,))

def publish():
    with db:
        completed = {row[0] for row in db.execute("SELECT file FROM done")}
        if completed == set(manifest):
            db.execute("UPDATE active SET name='new'")
        return db.execute("SELECT name FROM active").fetchone()[0]

stage("p1")
stage("p1")
try:
    stage("p2", True)
except RuntimeError:
    assert db.execute("SELECT count(*) FROM done").fetchone()[0] == 1
stage("p2")
print("before empty file", publish())
stage("p3")
assert publish() == "new"
result = db.execute("SELECT course,sum(n) FROM part GROUP BY course ORDER BY course")
rows = result.fetchall()
assert rows == [("CS", 2), ("OS", 2)]
print(publish(), rows)
```

```text
before empty file old
new [('CS', 2), ('OS', 2)]
```

## Reading the result

The second p1 replaces two grouped rows. The failed p2 attempt leaves no completion marker. Empty p3 contributes zero rows but supplies evidence that the worker actually read it. Local counting takes expected linear time in input rows and memory proportional to distinct keys in a part. A sorted external aggregation trades disk traffic for bounded memory.

Compare input and accepted row counts, report rejected schemas, inspect task duration percentiles and monitor the publication deadline. Protect intermediate records as strictly as source data and retire abandoned attempts only after readers release them. Streaming can reduce freshness delay. A batch replay remains useful for reconciliation.

## Interview questions

### Why is counting output files insufficient?

Task retries can create several files for one part while another is missing. Validate logical partition identity against the frozen manifest.

### Can workers combine averages locally?

Preserve sum and count so the reducer can weight unequal partitions correctly. Averaging local averages gives small files disproportionate influence.

### How would you handle a heavily skewed course?

Split that key into several deterministic subgroups, combine partial counts and merge those counts in a second pass. Ensure the operation is associative before changing the grouping.

## Revision

Freeze inputs, identify attempts separately from logical parts, verify completeness and publish through one visible decision.
