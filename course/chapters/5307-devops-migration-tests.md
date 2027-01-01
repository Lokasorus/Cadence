{"id": "devops-migration-tests", "p": "devops", "g": "DevOps and testing", "module": "Integration testing", "title": "Schema migrations and compatibility tests", "level": "Intermediate", "tags": ["Keep an old writer working during a schema change", "Integration testing"], "prerequisites": "SQL updates, defaults and transactions", "related": ["devops-database-isolation", "mern-conditional"], "sources": {"sqlite3 — DB-API 2.0 interface for SQLite databases — Python 3.12.16 documenta": "https://docs.python.org/3.12/library/sqlite3.html", "Transaction": "https://sqlite.org/lang_transaction.html", "ALTER TABLE": "https://www.sqlite.org/lang_altertable.html"}, "date": "2027-01-01"}

## Keep an old writer working during a schema change

The planner wants a revision number for optimistic editing. Existing rows contain only an ID and title. A new application version expects revision one for every previously unedited row. The deployment will briefly contain both old and new processes. Testing only a database created from the latest schema misses the risky interval.

A migration transforms an existing schema or data set. Backward compatibility means that a supported older application can still use the changed database. Start with an additive column carrying a default that matches the business rule. Older writers that name their columns omit revision and get the default. An older writer relying on the exact total number of columns can still fail.

## Verify behavior across versions

Create a representative old schema, seed a real row and run the proposed migration. Check existing values, insert through the old statement and perform a conditional update through the new one. Repeat the migration to verify the version gate. Finally, use the old reader against the modified row. This rehearses a rollback of application code while leaving compatible data in place.

Follow the two write paths in the diagram. They meet at one table. Accepting both statement formats does not guarantee that an older writer respects a newer concurrency invariant. Treat that as a separate release decision.

```dot
"Old Grid" -> "Add revision" [label="default 1"]
"Add revision" -> "Grid at 1"
"Old insert" -> "Flex at 1"
"Grid at 1" -> "Conditional edit" [label="expected 1"]
"Conditional edit" -> "Grid at 2"
"Grid at 2" -> "Old projection"
```

## Worked example

Use SQLite with an in-memory database. Grid starts with ID one. After the migration it reads as revision one. Add Flex with an explicit two-column insert. Its revision is also one. Rename Grid to Grid II and increase the revision atomically where the current revision equals one. One row changes. Repeat the same statement and zero rows change.

Now try the old positional statement with only two values and no column names. The table has three columns and SQLite rejects it. That failure is useful evidence. Roll out explicit column lists everywhere before expanding the schema.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
import sqlite3
from contextlib import closing

def upgrade(db):
    with db:
        version = db.execute("PRAGMA user_version").fetchone()[0]
        if version == 1:
            return False
        if version != 0:
            raise ValueError("unexpected schema")
        db.execute("BEGIN IMMEDIATE")
        db.execute("""ALTER TABLE tasks ADD COLUMN revision
                      INTEGER NOT NULL DEFAULT 1 CHECK(revision>=1)""")
        db.execute("PRAGMA user_version=1")
        return True

with closing(sqlite3.connect(":memory:")) as db:
    db.execute("CREATE TABLE tasks(id INTEGER PRIMARY KEY,title TEXT NOT NULL)")
    old = "INSERT INTO tasks(id,title) VALUES (?,?)"
    with db:
        db.execute(old,(1,"Grid"))
    assert upgrade(db) and not upgrade(db)
    db.execute(old,(2,"Flex"))
    before = db.execute("SELECT id,revision FROM tasks ORDER BY id").fetchall()
    assert before == [(1,1),(2,1)]
    print(before)
    edit = """UPDATE tasks SET title=?,revision=revision+1
              WHERE id=? AND revision=?"""
    changed = [db.execute(edit,("Grid II",1,1)).rowcount for _ in range(2)]
    assert changed == [1,0]
    assert db.execute("SELECT title FROM tasks WHERE id=1").fetchone() == ("Grid II",)
    print("changed",changed)
    try:
        db.execute("INSERT INTO tasks VALUES (?,?)",(3,"CSS"))
    except sqlite3.OperationalError as e:
        assert "columns" in str(e)
        print("positional writer incompatible")
    else:
        raise AssertionError("missing compatibility failure")
    db.commit()
```

```text
[(1, 1), (2, 1)]
changed [1, 0]
positional writer incompatible
```

## Reading the result

The version guard assumes a single migration runner and a trustworthy schema version. Serialize migrations and verify schema shape if drift is possible. SQLite's exact alteration and locking rules differ from other engines. Run the same old/new matrix on the production engine before planning a real migration. Closing the temporary connection removes the fixture.

An old update that changes a title without increasing revision can bypass stale-write detection. Keep the concurrency feature disabled until every writer participates or enforce an equivalent invariant at the storage boundary. Defer removing old fields until the rollback window has ended.

## Interview questions

### Why migrate a populated database?

New schemas can hide missing defaults and incorrect conversions. Include representative historical rows and verify values after migration.

### Is an additive column always safe?

Positional inserts and rigid decoders can fail when the shape expands. Query explicit columns and test the oldest supported binary.

### What if the new application must be rolled back immediately?

Keep the expanded schema if older readers and writers remain safe. Disable behavior relying on new invariants. For irreversible transformations plan a separately tested recovery or forward correction before rollout.

## Revision

Test upgrades from real starting shapes. Exercise old reads, old writes and new invariants. Distinguish schema compatibility from behavioral compatibility.
