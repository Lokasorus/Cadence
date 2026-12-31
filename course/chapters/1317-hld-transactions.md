{"id": "hld-transactions", "p": "system", "g": "Databases", "title": "Transactions", "level": "Intermediate", "tags": ["Choose a transaction boundary for importing a class roster", "Databases"], "prerequisites": "Database commits, rollback and retry identity", "related": ["hld-acid", "hld-micro"], "sources": {"PostgreSQL: Documentation: 19: 3.4. Transactions": "https://www.postgresql.org/docs/current/tutorial-transactions.html", "sqlite3 — DB-API 2.0 interface for SQLite databases — Python 3.15.3 documentation": "https://docs.python.org/3/library/sqlite3.html", "Transactional outbox pattern - AWS Prescriptive Guidance": "https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html"}, "date": "2026-12-31"}

## Choose a transaction boundary for importing a class roster

An administrator uploads 400 student IDs. Three are invalid. Should the valid 397 become members or should the entire class remain unchanged? Neither answer follows from the word transaction. The product must define which effects succeed together and what evidence a caller receives after partial failure.

Assume the chosen policy accepts valid rows and returns a stable report of rejected row positions. After import the reader must see either the previous roster or all newly accepted rows with their report. A crash before completion should publish neither. Committing each successful row independently would expose an unfinished import and make retries harder to explain.

```dot
"Upload" -> "Commit row 1"
"Commit row 1" -> "Commit row 2"
"Commit row 2" -> "Crash before report"
```

## Use savepoints for expected row failures

`POST /classes/{id}/imports` requires an authorized administrator and a batch ID. Store `member(class,student)` with a unique pair, `batch(id,input,report)` and a durable notification obligation if needed. The example uses a single class and records the exact input sequence for retry comparison. A real batch identity must also include the tenant and class. `GET /imports/{id}` returns the committed report to authorized staff.

Start an outer transaction. Create a savepoint before each row. Roll back only that row on a known invalid student or duplicate membership. Release the savepoint and continue. Unexpected failures abort the outer transaction. Releasing an inner savepoint does not independently commit the row while the outer transaction is active. Persist the report before committing, then allow another worker to send notifications.

```dot
"Outer transaction" -> "Row savepoint"
"Row savepoint" -> "Accept row"
"Row savepoint" -> "Undo rejected row"
{"Accept row" "Undo rejected row"} -> "Next row or report"
"Next row or report" -> "Commit roster and report"
```

## Worked example

Start with students 1, 2 and 3 registered. Import [1,9,2,1]. Positions two and four are rejected because student 9 is absent and student 1 repeats. An injected failure before writing the report should leave zero members. A second attempt should commit 1 and 2 with the two rejected positions. A third attempt reuses that report instead of reprocessing already inserted rows.

At 30 concurrent uploads of 400 rows, a burst contains 12,000 candidate memberships. At 100 bytes per row this is 1.2 MB of input. Processing the burst in ten seconds requires about 1,200 row decisions/s. Keeping 10,000 reports of 2 KB consumes about 20 MB.

## Implementation

Save as `hld-transactions.py` and run `python hld-transactions.py` with Python 3.11 or newer.

```python
import sqlite3
import json

db = sqlite3.connect(":memory:")
db.executescript("""
PRAGMA foreign_keys=ON;
CREATE TABLE student(id INTEGER PRIMARY KEY);
INSERT INTO student VALUES(1),(2),(3);
CREATE TABLE member(id INTEGER PRIMARY KEY REFERENCES student(id));
CREATE TABLE batch(id TEXT PRIMARY KEY,payload TEXT,rejected TEXT);
""")

def apply(key, ids, interrupt=False):
    payload = json.dumps(ids)
    with db:
        db.execute("BEGIN IMMEDIATE")
        old = db.execute("SELECT payload,rejected FROM batch WHERE id=?", (key,)).fetchone()
        if old:
            if old[0] != payload:
                raise ValueError("different input")
            return json.loads(old[1])
        rejected = []
        for pos, student in enumerate(ids, 1):
            db.execute("SAVEPOINT item")
            try:
                db.execute("INSERT INTO member VALUES(?)", (student,))
            except sqlite3.IntegrityError:
                db.execute("ROLLBACK TO item")
                rejected.append(pos)
            db.execute("RELEASE item")
        if interrupt:
            raise RuntimeError("interrupted")
        db.execute("INSERT INTO batch VALUES(?,?,?)", (key,payload,json.dumps(rejected)))
        return rejected

ids = [1,9,2,1]
try:
    apply("x", ids, True)
except RuntimeError:
    print("after failure", db.execute("SELECT count(*) FROM member").fetchone()[0])
print(apply("x",ids), apply("x",ids))
print(db.execute("SELECT * FROM member ORDER BY id").fetchall())
```

```text
after failure 0
[2, 4] [2, 4]
[(1,), (2,)]
```

## Reading the result

The report is identical on retry. The integrity exception handler is deliberately scoped to the one insert in this small schema. As constraints grow, classify known row errors and rethrow unfamiliar conditions. Validate integer input at the API boundary. Never treat a disk or connection failure as an ordinary rejected row.

For b rows and n existing memberships the indexed inserts cost about O(b log(n+b)) plus savepoint and storage overhead. Long transactions hold resources, so bound the batch size. Larger imports can stage rows in chunks and atomically publish a new roster version. Monitor transaction duration, lock waits, rejection categories and abandoned staging batches. Restrict retention of personally identifying import data.

## Interview questions

### Why does one savepoint per row help?

A recognized row error can discard that row's changes without losing earlier valid work. The outer transaction still controls when the complete batch becomes visible.

### How would strict all-or-nothing import differ?

Validate the batch, reject it on any invalid row and roll back the entire transaction. Keep failure diagnostics outside the rolled-back data if callers need to retrieve them later.

### Can a retry infer success by counting memberships?

Existing members might have been present before this import or added by another one. A receipt tied to the original batch and payload supplies direct evidence.

## Revision

Define the visible unit of work. Use savepoints for expected local errors and commit the final report with the accepted data.
