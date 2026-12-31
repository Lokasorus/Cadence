{"id": "concurrency", "p": "book", "g": "DBMS", "title": "Concurrency control", "level": "Intermediate", "tags": ["Detecting stale edits with a version", "DBMS"], "prerequisites": "Transactions and update counts", "related": ["serial", "locking"], "sources": {"Concurrency Control in DBMS - GeeksforGeeks": "https://www.geeksforgeeks.org/dbms/concurrency-control-in-dbms/", "What is Multi-Version Concurrency Control (MVCC) in DBMS? - GeeksforGeeks": "https://www.geeksforgeeks.org/dbms/what-is-multi-version-concurrency-control-mvcc-in-dbms/", "Isolation In SQLite": "https://www.sqlite.org/isolation.html", "PostgreSQL: Documentation: 19: 13.2. Transaction Isolation": "https://www.postgresql.org/docs/current/transaction-iso.html"}, "date": "2026-12-31"}

## Detecting stale edits with a version

Two devices open the same note. Ada corrects the title while Bo edits a paragraph in a stale copy. A blind update sends every field, so Bo can accidentally undo Ada's correction. Each transaction can be internally valid and still implement a broken editing protocol.

Optimistic concurrency control reads a version with the data. A later change includes that version in its predicate and advances it atomically. A zero-row result means the caller no longer owns a current snapshot or the record has disappeared. The application can reload, merge nonoverlapping edits or ask the user to resolve a conflict.

A pessimistic approach obtains a conflicting lock while deciding what to do. That works for short database operations. Keeping a lock open while a person types can block other editors for minutes and ties availability to the client's connection.

```dot
"Version 4" -> {"Ada reads 4" "Bo reads 4"}
"Ada reads 4" -> "Write if 4 · now 5"
"Bo reads 4" -> "Write if 4 · zero rows" -> "Reload version 5"
```

## Worked example

Both editors read revision 4. Ada's update changes the title and advances revision to 5. Bo's old predicate matches nothing. Bo reloads, sees that the title changed and applies only the paragraph edit against revision 5. Version 6 should contain both changes.

## Implementation

Save as `concurrency.py` and run `python concurrency.py` with Python 3.11 or newer.

```python
import sqlite3
db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE note(id INTEGER PRIMARY KEY,title TEXT,body TEXT,rev INTEGER NOT NULL);
INSERT INTO note VALUES(1,'Draft','Old',4);
""")
def read():
    return db.execute("SELECT title,body,rev FROM note WHERE id=1").fetchone()
def save(title,body,rev):
    with db:
        return db.execute("""UPDATE note SET title=?,body=?,rev=rev+1
                           WHERE id=1 AND rev=?""",(title,body,rev)).rowcount

a,b = read(),read()
assert save("Final",a[1],a[2]) == 1
assert save(b[0],"Edited",b[2]) == 0
print("conflict",read())
title,body,v = read()
assert body == b[1]
assert save(title,"Edited",v)==1
print("merged",read())
assert read()==("Final","Edited",6)
db.close()
```

```text
conflict ('Final', 'Old', 5)
merged ('Final', 'Edited', 6)
```

## Reading the result

The example deterministically interleaves two logical clients on one connection. It tests stale writes without relying on timing. The merge is safe only because the latest body still equals Bo's original body. For a changed body the application needs a real conflict policy. A primary-key lookup plus version comparison typically takes O(log n) index work. At high contention retries can dominate.

## A second case · Isolation and lost updates

Isolation failures differ by what changes between observations. A dirty read sees unfinished work. A nonrepeatable read sees a changed committed value. A phantom changes membership in a predicate result. A lost update arises when a stale computed value replaces another writer’s completed change.

Two clients see 100 and each adds 17. Both save 117, leaving one increment unrepresented. An atomic update that adds 17 to the current database value twice can produce 134, with concurrent conflicts handled according to the engine.

An optimistic alternative checks a version in the update condition. If zero rows change, reread and retry the entire decision.

## Interview questions

### Why not compare only a timestamp?

Coarse resolution and inconsistent clocks can assign the same timestamp to distinct versions. A monotonically updated row revision makes the required equality explicit.

### Does a per-row version prevent write skew?

Two transactions can modify different rows after reading a shared condition. Neither version check necessarily conflicts. Protect the shared invariant separately.

### How do you handle a deleted and recreated row?

A recycled ID and reset version can make an obsolete edit appear current. Preserve a unique lifetime identifier or prevent identifier reuse.

## Revision

Read data with its version, conditionally update and check affected rows. A retry must reconcile the new state before applying stale intent.
