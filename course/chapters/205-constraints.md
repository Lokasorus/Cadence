{"id": "constraints", "p": "book", "g": "DBMS", "title": "Constraints", "level": "Intermediate", "tags": ["Encoding what must never be stored", "DBMS"], "prerequisites": "Keys and foreign references", "related": ["keys", "acid"], "sources": {"SQLite Foreign Key Support": "https://www.sqlite.org/foreignkeys.html", "SQL IS NULL - GeeksforGeeks": "https://www.geeksforgeeks.org/sql/sql-is-null-operator/", "Query Language Understood by SQLite": "https://sqlite.org/lang.html"}, "date": "2026-12-31"}

## Encoding what must never be stored

A study tracker allows one score between zero and one hundred per student and quiz. A score must refer to a real student. A missing submission should be represented by absence of a result. Input validation in the UI improves feedback, but an import or second client can bypass it. The database must defend the invariant for every writer.

A CHECK rejects a false expression. Under SQL three-valued logic, comparison with NULL can yield unknown, which a check may accept. NOT NULL states the separate presence requirement. A composite primary key handles duplicates, and a foreign key ties the row to an existing parent. An explicit delete rule determines whether a parent can disappear.

```dot
"Proposed score" -> "Present and in range" -> "Parent exists" -> "Pair unique" -> "Accept"
{"Present and in range" "Parent exists" "Pair unique"} -> "Reject invalid change"
```

## Worked example

Insert one valid score. Then try a duplicate quiz, an absent parent, a missing score and a score of 101. Each attempt should fail independently, leaving the original row unchanged. Catch only integrity errors so an unrelated SQL syntax error still fails the program.

## Implementation

Save as `constraints.py` and run `python constraints.py` with Python 3.11 or newer.

```python
import sqlite3
db = sqlite3.connect(":memory:")
db.executescript("""
PRAGMA foreign_keys=ON;
CREATE TABLE student(id INTEGER PRIMARY KEY);
INSERT INTO student VALUES(1);
CREATE TABLE score(
 student INTEGER NOT NULL REFERENCES student(id) ON DELETE RESTRICT,
 quiz INTEGER NOT NULL,
 mark INTEGER NOT NULL CHECK(mark BETWEEN 0 AND 100),
 PRIMARY KEY(student,quiz)
);
""")
for row in [(1,1,80),(1,1,90),(2,1,50),(1,2,None),(1,2,101)]:
    try:
        with db:
            db.execute("INSERT INTO score VALUES(?,?,?)",row)
        print("accepted",row)
    except sqlite3.IntegrityError:
        print("rejected",row)
assert db.execute("SELECT * FROM score").fetchall()==[(1,1,80)]
db.close()
```

```text
accepted (1, 1, 80)
rejected (1, 1, 90)
rejected (2, 1, 50)
rejected (1, 2, None)
rejected (1, 2, 101)
```

## Reading the result

Each transaction commits or rolls back one attempt. Parameter binding keeps values separate from SQL syntax. A range check costs constant work per row. Uniqueness and parent checks typically perform indexed lookups. When deleting a parent, an index on the referencing columns can avoid scanning the entire child table.

## Interview questions

### Would a DEFAULT replace NOT NULL?

A default is used when a column is omitted. Explicitly supplying NULL can still violate the presence requirement. Declare both if both behaviors are needed.

### What happens when the student is deleted?

RESTRICT prevents deletion while child scores refer to the student. CASCADE would remove dependent rows, which may be inappropriate for an audit history.

### Can a row check enforce a class capacity of thirty?

A per-row predicate cannot safely count all other concurrent inserts. Model limited seats with unique claims or coordinate a transaction on a shared capacity record.

## Revision

Distinguish presence, value range, identity and references. Test each rule independently, including missing values and attempted parent deletion.
