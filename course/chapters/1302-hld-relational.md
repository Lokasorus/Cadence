{"id": "hld-relational", "p": "system", "g": "Databases", "title": "Relational", "level": "Intermediate", "tags": ["Protect a registration across related tables", "Databases"], "prerequisites": "Primary keys, foreign keys and transactions", "related": ["constraints", "joins", "hld-data-choice"], "sources": {"PostgreSQL: Documentation: 19: 5.5. Constraints": "https://www.postgresql.org/docs/current/ddl-constraints.html", "PostgreSQL: Documentation: 19: 3.4. Transactions": "https://www.postgresql.org/docs/current/tutorial-transactions.html", "sqlite3 — DB-API 2.0 interface for SQLite databases — Python 3.15.3 documentation": "https://docs.python.org/3/library/sqlite3.html"}, "date": "2026-12-31"}

## Protect a registration across related tables

A student can enroll in a section only if the section exists, the student exists and a seat remains. A spreadsheet-style row containing a student's name, section title and seat count on every enrollment creates multiple copies of changing facts. A relational model assigns each fact a key and expresses relationships with constraints.

Use `student(id,name)`, `section(id,capacity,remaining)` and `enrollment(student_id,section_id)`. The pair is the enrollment identity. Foreign keys prevent dangling references. A row check keeps remaining between zero and capacity. That check cannot on its own ensure that the count agrees with the number of enrollments. The enrollment transaction owns that cross-table invariant.

```dot
"Student record" -> "Enrollment pair"
"Section record" -> "Enrollment pair"
"Application check" -> "Later insert"
```

## Make the transaction the authority

`POST /sections/{id}/enrollments` uses the authenticated student. Return an existing enrollment on retry. Otherwise decrement remaining only if it is positive, then insert the relationship in the same transaction. If a foreign key fails, restore the count by rolling back. All writers, including administrative imports, must observe the same rule. A periodic reconciliation query detects drift from old data or operational mistakes.

`GET /me/sections` joins the current student's memberships to sections. The composite key supports student-first access. Add a reverse index for a section roster. If rosters overwhelm the writer, serve read-only reporting from a replica and route confirmation reads to the writer until the replica has caught up.

```dot
"Enrollment API" -> "Writer transaction"
"Writer transaction" -> {"Seat decrement" "Membership insert"}
"Seat decrement" -> "Commit together"
"Membership insert" -> "Commit together"
"Commit together" -> "Roster replica"
```

## Worked example

Suppose 50,000 students each take six sections. At 64 bytes per relationship, 300,000 rows need 19.2 MB before indexes. If one quarter of enrollment requests arrive in five minutes, that window averages 250 writes/s. At 1 KB of receipt payload, responses use 250 KB/s. A popular section may receive most traffic even though the total dataset fits in memory.

Start with a two-seat section. Enroll student 1. Attempt to enroll an unknown student after decrementing. The foreign key fails. Check that the seat survived and offer it to student 2. A replay must consume nothing.

## Implementation

Save as `hld-relational.py` and run `python hld-relational.py` with Python 3.11 or newer.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
PRAGMA foreign_keys=ON;
CREATE TABLE student(id INTEGER PRIMARY KEY,name TEXT NOT NULL);
CREATE TABLE section(id INTEGER PRIMARY KEY,capacity INTEGER NOT NULL,
                     remaining INTEGER NOT NULL CHECK(remaining BETWEEN 0 AND capacity));
CREATE TABLE enrollment(
    student_id INTEGER NOT NULL REFERENCES student(id),
    section_id INTEGER NOT NULL REFERENCES section(id),
    PRIMARY KEY(student_id,section_id));
CREATE INDEX roster ON enrollment(section_id,student_id);
INSERT INTO student VALUES(1,'Ira'),(2,'Dev'),(3,'Lee');
INSERT INTO section VALUES(7,2,2);
""")

def enroll(student, section):
    with db:
        db.execute("BEGIN IMMEDIATE")
        if db.execute("SELECT 1 FROM enrollment WHERE student_id=? AND section_id=?",
                      (student,section)).fetchone():
            return "already enrolled"
        change = db.execute("""UPDATE section SET remaining=remaining-1
                               WHERE id=? AND remaining>0""", (section,))
        if not change.rowcount:
            return "unavailable"
        db.execute("INSERT INTO enrollment VALUES(?,?)", (student,section))
        return "enrolled"

print(enroll(1,7))
try:
    enroll(99,7)
except sqlite3.IntegrityError:
    print("remaining", db.execute("SELECT remaining FROM section").fetchone()[0])
print(enroll(2,7), enroll(2,7), enroll(3,7))
drift = db.execute("""SELECT s.id FROM section s LEFT JOIN enrollment e
                      ON s.id=e.section_id GROUP BY s.id
                      HAVING s.capacity-s.remaining<>count(e.student_id)""").fetchall()
print("drift", drift)
assert not drift
```

```text
enrolled
remaining 1
enrolled already enrolled unavailable
drift []
```

## Reading the result

The remaining count is one after failure. The final audit uses a left join so sections without students still participate. Counting a nullable joined student field avoids counting the empty side of that join as a membership. A successful request uses a bounded number of indexed operations, roughly logarithmic in each table size. The full audit scans relationships and may require grouping work.

SQLite uses an early write transaction in this exercise. A server database can use row-level coordination with an appropriate isolation policy. Concurrent duplicate attempts may require handling a unique conflict by rolling back and reading the committed membership. Record lock wait, abort rate and unavailable responses separately. Restore related tables to the same recovery point and rerun reconciliation before reopening writes.

## Interview questions

### Could remaining be derived from the roster?

Yes. Derivation avoids counter drift, but checking available space concurrently still requires serialization or an equivalent seat allocation rule. A stored counter trades extra write discipline for cheaper availability reads.

### Why index both column orders?

Enrollment lookup for one student and roster lookup for one section start from different keys. An index ordered by student then section does not put every member of a section in one contiguous range.

### Would splitting by student preserve the seat check?

It places one section's competing students on different partitions. Keep seat ownership with a section authority, or allocate distinct seat rights to partitions and reconcile unused capacity. Cross-partition atomicity becomes an explicit design cost.

## Revision

Store each mutable fact once, enforce relationships with keys and protect cross-row business rules with a transaction and an audit.
