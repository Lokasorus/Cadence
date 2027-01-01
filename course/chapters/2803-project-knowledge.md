{"id": "project-knowledge", "p": "ai", "g": "Generative AI", "title": "Knowledge base", "level": "Intermediate", "tags": ["Keep a searchable knowledge base current through edits", "Projects"], "prerequisites": "Transactions, full-text search and document metadata", "related": ["rag-storage", "rag-production", "ai-privacy"], "sources": {"SQLite · FTS5 extension": "https://www.sqlite.org/fts5.html", "SQLite · Upsert": "https://www.sqlite.org/lang_upsert.html", "LangChain · Retrieval": "https://docs.langchain.com/oss/python/langchain/retrieval"}, "date": "2027-01-01", "module": "Projects"}

## Keep a searchable knowledge base current through edits

A tutor cites a course announcement from last month. The instructor corrected the room number this morning, yet both numbers appear in search. Appending every upload has made a very complete archive and a poor source of current answers. The project needs an explicit rule for which revision a learner may see.

Use three identities. The collection describes the scope a reader is allowed to access. A logical document identifies one announcement across edits. A monotonically increasing revision orders changes for that document. Reject updates with a smaller revision and treat an identical retry as a harmless duplicate. Two different payloads claiming the same revision are a conflict worth investigating.

## Coordinate the store and index

The database holds the current content and revision. A full-text index maps words to rows. Updating one without the other creates a window in which search may omit an answer or point to obsolete material. SQLite lets both structures participate in a local transaction. For this small project, give each current document a permanent integer key and reuse that key as the full-text row identifier.

Deletion keeps the revision marker and removes the searchable text. This marker is often called a tombstone. Without it a delayed upload could recreate a document that had already been removed. The marker also needs a retention policy tied to the maximum replay period.

```dot
"Revisioned event" -> "Compare current row"
"Compare current row" -> "Reject old event"
"Compare current row" -> "One transaction"
"One transaction" -> "Current text"
"One transaction" -> "Search index"
"Search index" -> "Scoped evidence"
"Current text" -> "Scoped evidence"
```

## Worked example

Two courses use the key `lab`. The biology instructor moves the lab from Indigo to Cedar. The art course stays in Indigo. A delayed biology update arrives after a deletion. Test isolation, a duplicate upload, an injected rollback and the late event with a single in-memory SQLite database compiled with FTS5.

## Implementation

Save as `project-knowledge.py` and run `python project-knowledge.py` with Python 3.11 or newer.

```python
import sqlite3
import re

db = sqlite3.connect(":memory:")
db.execute("""CREATE TABLE docs(
    id INTEGER PRIMARY KEY, scope TEXT, name TEXT, rev INTEGER, body TEXT,
    UNIQUE(scope, name))""")
db.execute("CREATE VIRTUAL TABLE idx USING fts5(body)")

def apply(scope, name, rev, body, interrupt=False):
    with db:
        old = db.execute("SELECT id,rev,body FROM docs WHERE scope=? AND name=?",
                         (scope, name)).fetchone()
        if old and rev <= old[1]:
            if rev == old[1] and body != old[2]:
                raise ValueError("conflicting revision")
            return False
        row = db.execute("""INSERT INTO docs(scope,name,rev,body) VALUES(?,?,?,?)
            ON CONFLICT(scope,name) DO UPDATE SET rev=excluded.rev,body=excluded.body
            RETURNING id""", (scope, name, rev, body)).fetchone()[0]
        db.execute("DELETE FROM idx WHERE rowid=?", (row,))
        if interrupt:
            raise RuntimeError("index refresh stopped")
        if body is not None:
            db.execute("INSERT INTO idx(rowid,body) VALUES(?,?)", (row, body))
        return True

def find(scope, word):
    if not re.fullmatch("[a-zA-Z]+", word):
        raise ValueError("one term required")
    return db.execute("""SELECT name,rev,docs.body FROM idx
        JOIN docs ON docs.id=idx.rowid
        WHERE idx MATCH ? AND scope=? ORDER BY docs.id""",
        ('"' + word + '"', scope)).fetchall()

apply("bio", "lab", 1, "Room Indigo")
apply("art", "lab", 1, "Room Indigo")
try:
    apply("bio", "lab", 2, "Room Cedar", True)
except RuntimeError:
    assert find("bio", "Indigo") == [("lab", 1, "Room Indigo")]
apply("bio", "lab", 2, "Room Cedar")
assert not apply("bio", "lab", 2, "Room Cedar")
print(find("bio", "Cedar"))
print(find("art", "Indigo"))
assert not find("bio", "Indigo")
apply("bio", "lab", 3, None)
assert not apply("bio", "lab", 2, "Room Cedar")
print(find("bio", "Cedar"))
db.close()
```

```text
[('lab', 2, 'Room Cedar')]
[('lab', 1, 'Room Indigo')]
[]
```

## Reading the result

The injected failure occurs after removal of the old index row. Leaving the transaction with an exception rolls back both mutations. The second attempt publishes revision two, with one searchable copy. The deletion advances biology to revision three. A replay at revision two can no longer win. The art result remains unchanged because its document identity includes a different scope.

This example serializes writers on one connection. With concurrent writers, use a transaction that obtains the write lock before reading or use a conditional update and check the returned version. The code assumes trusted collection identity and SQLite 3.35 or later with FTS5. Authorize the collection before the query and before displaying any saved citation.

## Adding generated answers

Pass only visible results with revision identifiers to the generator. Recheck revisions before displaying an answer if the query can overlap a deletion. When a vector store lives elsewhere, record a pending indexing event in the document transaction. Have an idempotent consumer publish the new vectors. Filter obsolete hits against current revision state until cleanup completes.

## Interview questions

### Why retain an empty row after deletion?

Its revision tells the ingester which older changes are obsolete. Removing it immediately loses that ordering information.

### How would you evaluate how current the answers are?

Record the elapsed time between accepting a change and returning the corrected evidence. Test deletions and out-of-order events separately.

### What happens if an embedding model changes?

Build a new index with the matching query encoder, compare recall on a fixed set, and switch readers together. Keep the previous pair available until the rollback period ends.

## Revision

Choose stable document identity and enforce revision ordering. Make edits, retries and deletion visible consistently to retrieval and to citations.
