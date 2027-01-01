{"id": "rag-storage", "p": "ai", "g": "Generative AI", "title": "Storage", "level": "Intermediate", "tags": ["Publish complete retrieval snapshots with a transactional pointer", "RAG"], "prerequisites": "Transactions, source revisions and embedding metadata", "related": ["rag-embedding", "vec-pgvector", "rag-loading"], "sources": {"Python · SQLite database interface": "https://docs.python.org/3/library/sqlite3.html", "LangChain · Retrieval": "https://docs.langchain.com/oss/python/langchain/retrieval"}, "date": "2027-01-01", "module": "RAG"}

## Publish complete retrieval snapshots with a transactional pointer

A course manual is reissued. Three passages change, one disappears and the replacement embedding job stops halfway through. If a reader searches the live table during the update, the results can combine old rules with new exceptions. The storage design needs a clear answer to which generation is visible at any instant.

## Group the records required to answer a query

A retrieval record can include a passage ID, original text, source revision, encoder version, eligibility fields and vector. A generation identifies a mutually consistent set of these records. A separate pointer identifies the currently published generation. Build the replacement under another generation, check completeness, then change the pointer as a final atomic operation.

A reader should resolve the generation once and use it for both ranking and source lookup. If each stage independently reads the newest pointer, an update between the stages can attach the wrong source text. An old generation may need to remain available for in-flight queries, subject to retention and access revocation requirements.

## Plan for deletions

A replacement snapshot contains exactly the active passages. A deleted passage is absent from it. Incremental systems often need tombstones or an explicit deletion list. Publishing a new version does not by itself erase old text from backups or caches. Handle retention and revoked permissions separately from normal replacement.

```dot
"Build revision 1" -> "Active pointer"
"Stage revision 2" -> "Completeness check"
"Completeness check" -> "Rollback partial rows" [label="fail"]
"Completeness check" -> "Active pointer" [label="pass"]
"Active pointer" -> "Read one snapshot"
```

## Worked example

Create an in-memory SQLite store with a composite primary key and one active row. Publish version one. Try to publish version two with only one of its two expected passages and verify that the transaction rolls back. Publish a complete version two, replacing one passage and removing another. The two vector columns are ordinary numbers so the snapshot logic stays visible.

## Implementation

Save as `rag-storage.py` and run `python rag-storage.py` with Python 3.11 or newer.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE chunk (
    gen INTEGER, id TEXT, body TEXT NOT NULL, x REAL, y REAL,
    PRIMARY KEY(gen, id)
);
CREATE TABLE active (slot INTEGER PRIMARY KEY CHECK(slot=1), gen INTEGER);
""")

def publish(gen, rows, expected):
    with db:
        db.executemany("INSERT INTO chunk VALUES (?, ?, ?, ?, ?)",
                       [(gen, *r) for r in rows])
        found = {r[0] for r in db.execute("SELECT id FROM chunk WHERE gen=?", (gen,))}
        if found != expected:
            raise ValueError("incomplete snapshot")
        db.execute("INSERT INTO active VALUES (1, ?) ON CONFLICT(slot) "
                   "DO UPDATE SET gen=excluded.gen", (gen,))

def read():
    return db.execute("SELECT gen, id, body FROM chunk "
                      "JOIN active USING(gen) ORDER BY id").fetchall()

publish(1, [("a", "Monday", 1, 0), ("b", "Room 5", 0, 1)], {"a", "b"})
before = read()
try:
    publish(2, [("a", "Friday", 1, 0)], {"a", "c"})
except ValueError as err:
    print(err)
assert read() == before
assert db.execute("SELECT count(*) FROM chunk WHERE gen=2").fetchone()[0] == 0
publish(2, [("a", "Friday", 1, 0), ("c", "Room 7", 0, 1)], {"a", "c"})
print(before)
print(read())
assert [row[1] for row in read()] == ["a", "c"]
db.close()
```

```text
incomplete snapshot
[(1, 'a', 'Monday'), (1, 'b', 'Room 5')]
[(2, 'a', 'Friday'), (2, 'c', 'Room 7')]
```

## Reading the result

A failed publication leaves both the active pointer and the staged row count unchanged. The final join selects version two only. Passage b still exists in generation one, yet it cannot appear in the active result. The expected ID set detects a wrong replacement even when the row count happens to match.

The example assumes one writer, unique generation numbers and an independent expected manifest. It checks membership only. Production validation must also verify source revisions, encoder identity, permissions and vector quality. Concurrent publishers need a rule preventing an older worker from replacing a newer generation.

## Move beyond one database

A relational transaction cannot atomically commit an unrelated managed vector service. Build an isolated index generation, wait for its visibility checks and publish a versioned routing record referencing both stores. Retry safely on partial failure. Garbage-collect unpublished builds and retire old generations only after outstanding readers and retention policies permit it.

## Interview questions

### Why avoid updating the live collection row by row?

A query can observe a mixture of revisions and partially applied deletions. A version switch lets readers select one coherent state.

### Is a row count sufficient for validation?

Two snapshots can have the same number of rows but different IDs. Compare expected membership, then check revision and content invariants independently.

### How would you roll back a poor embedding model?

Route new requests to a validated earlier index with its compatible query encoder. Verify current access policy and source freshness before reopening an older snapshot.

## Revision

Stage immutable generations, validate them against an independent manifest and publish by switching one pointer. Keep readers bound to a consistent version.
