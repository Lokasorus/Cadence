{"id": "multi-state", "p": "ai", "g": "Agentic AI", "title": "Shared state", "level": "Advanced", "tags": ["Prevent stale decisions from overwriting a shared draft", "Multi-agent"], "prerequisites": "Transactions and concurrent updates", "related": ["multi-communication", "lg-reducers", "mem-state"], "sources": {"LangGraph · Graph API": "https://docs.langchain.com/oss/python/langgraph/graph-api", "LangGraph · Persistence": "https://docs.langchain.com/oss/python/langgraph/persistence", "LangGraph · Persistence and durable execution": "https://docs.langchain.com/oss/python/langgraph/durable-execution"}, "date": "2027-01-01", "module": "Multi-agent"}

## Prevent stale decisions from overwriting a shared draft

Two agents read revision 7 of a report. The editor adds a title while the fact checker adds a citation. If each agent writes its entire copy, the second write can erase the first. This lost update is especially hard to detect when both calls return success and both drafts are grammatical.

Treat a read as a snapshot with a revision. Each proposal records the revision that informed it. The store applies the change only if that revision is still current, then advances the revision in the same operation. A failed comparison tells the proposer that its assumptions deserve another look.

## Choose conflict semantics per field

Two distinct evidence references may be safely combined by set union. Two decisions about the final title may require an editor. Even changes to different fields can conflict when the meaning of one depends on the other. A citation attached to a deleted claim should trigger review.

Optimistic concurrency works well when most writers touch different records or updates are infrequent. It allows slow model inference outside a database transaction. A heavily contested record can spend most of its time recomputing rejected proposals, making a serialized owner attractive.

```dot
"revision 7" -> "title proposal"
"revision 7" -> "citation proposal"
"title proposal" -> "commit revision 8"
"citation proposal" -> "stale base"
"stale base" -> "read 8 and reconsider" -> "commit 9"
```

## Worked example

SQLite stores a report as one row. Both agents read the same version before either writes. We schedule the writes explicitly to reproduce a race without relying on OS scheduling. The second agent checks the claim again before attaching the citation to the current draft.

## Implementation

Save as `multi-state.py` and run `python multi-state.py` with Python 3.11 or newer.

```python
import sqlite3
from contextlib import closing

def read(db):
    return db.execute("SELECT rev, title, claim, cite FROM draft "
                      "WHERE id=1").fetchone()

def commit(db, base, title, claim, cite):
    with db:
        result = db.execute(
            "UPDATE draft SET rev=rev+1, title=?, claim=?, cite=? "
            "WHERE id=1 AND rev=?", (title, claim, cite, base))
        return result.rowcount == 1

with closing(sqlite3.connect(":memory:")) as db:
    db.execute("CREATE TABLE draft(id INTEGER PRIMARY KEY, rev INT,"
               "title TEXT, claim TEXT, cite TEXT)")
    db.execute("INSERT INTO draft VALUES(1,7,'Notes','Water expands',NULL)")
    db.commit()
    a, b = read(db), read(db)
    assert commit(db, a[0], "Freezing", a[2], a[3])
    stale = commit(db, b[0], b[1], b[2], "page 3")
    print("old proposal accepted", stale)
    assert not stale
    rev, title, claim, cite = read(db)
    if claim == b[2] and cite is None:
        assert commit(db, rev, title, claim, "page 3")
    assert read(db) == (9, "Freezing", "Water expands", "page 3")
    print(read(db))
```

```text
old proposal accepted False
(9, 'Freezing', 'Water expands', 'page 3')
```

## Reading the result

The predicate on revision converts the stale update into zero affected rows. The subsequent proposal keeps the new title. Checking the claim for equality models a dependency check. It does not verify the scientific content or whether page 3 supports it. Evidence review remains a separate responsibility.

A primary key directs the database to one record. The important scaling cost is contention on that record. Limit retries, measure stale proposal rates and preserve the rejected change for a reviewer when recomputation fails. For multiple rows that must change together, check all relevant versions inside one transaction and roll back on any conflict.

## Interview questions

### Why avoid checking the revision with a separate read immediately before writing?

Another writer can commit in the interval. The conditional update performs the check at the point of change.

### Why advance the revision when the title returns to an earlier value?

An intervening change may have invalidated dependent decisions. A monotonic revision records that the document changed even when one field looks familiar.

### Can a reducer eliminate all conflicts?

Only with a merge law that preserves the domain invariant. Concatenating two mutually exclusive approvals preserves both strings while violating the decision rule.

## Revision

Record the base revision. After a stale write, reconsider the proposal against the latest dependencies and commit with another conditional update.
