{"id": "agentprod-approval", "p": "ai", "g": "Agentic AI", "title": "Approval gates", "level": "Advanced", "tags": ["Consume a human approval exactly once inside a transaction", "Production"], "prerequisites": "Conditional writes, identity and expiry", "related": ["lg-approval", "tool-approval", "agentprod-permissions"], "sources": {"LangChain · Human review": "https://docs.langchain.com/oss/python/langchain/human-in-the-loop", "LangGraph · Interrupts": "https://docs.langchain.com/oss/python/langgraph/interrupts", "OWASP · Authorization guidance": "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html"}, "date": "2027-01-01", "module": "Production"}

## Consume a human approval exactly once inside a transaction

A coordinator asks an instructor to approve publishing a review sheet. The instructor sees version 12. The author later changes the examples and creates version 13. The old confirmation should never publish the revised content. A durable gate needs to bind the decision to the resource, operation, approved revision, reviewer and expiration time.

A useful review screen displays the exact change and audience from trusted application state. Store the decision separately from model text. Human review authorizes a particular intent. The executor must still verify its current authority and the validity of the intent when applying it.

## Close the interval between checking and acting

Reading an unused approval and marking it consumed in two independent transactions can let racing requests act twice. Atomically claim the approval and perform the matching local write. If the document revision has changed, roll back the entire transaction and request a new decision.

External publication cannot usually participate in the same local transaction. In that case record one pending publication in an outbox with a unique operation key and let a delivery worker reconcile the external outcome.

```dot
"review version 12" -> "approved record"
"approved record" -> "claim if unused and fresh"
"claim if unused and fresh" -> "match current revision"
"match current revision" -> "commit publication"
"match current revision" -> "rollback" [label="changed"]
```

## Worked example

The test database contains two approved publication records and one sheet at revision 12. Record A refers to revision 11. B matches the current revision and expires at tick 50. The only permitted action in this database is publication of that sheet by the designated reviewer. No external service receives anything.

## Implementation

Save as `agentprod-approval.py` and run `python agentprod-approval.py` with Python 3.11 or newer.

```python
import sqlite3
from contextlib import closing

def publish(db, token, reviewer, now):
    with db:
        claim = db.execute(
            "UPDATE consent SET used=1 WHERE token=? AND reviewer=? "
            "AND used=0 AND expires>? RETURNING doc,rev",
            (token, reviewer, now)).fetchone()
        if claim is None:
            raise PermissionError("unavailable")
        changed = db.execute(
            "UPDATE sheets SET published=1 WHERE id=? AND rev=? "
            "AND published=0", claim)
        if changed.rowcount != 1:
            raise ValueError("new review required")
    return "published"

with closing(sqlite3.connect(":memory:")) as db:
    db.executescript("""
        CREATE TABLE consent(token TEXT PRIMARY KEY, reviewer TEXT,
          doc INT, rev INT, expires INT, used INT);
        CREATE TABLE sheets(id INTEGER PRIMARY KEY, rev INT, published INT);
        INSERT INTO sheets VALUES(1,12,0);
        INSERT INTO consent VALUES('A','mentor',1,11,50,0),
                                  ('B','mentor',1,12,50,0);
    """)
    results = []
    for args in [("A","mentor",10), ("B","guest",11),
                 ("B","mentor",20), ("B","mentor",21)]:
        try:
            results.append(publish(db, *args))
        except (PermissionError, ValueError) as e:
            results.append(str(e))
    assert results.count("published") == 1
    assert db.execute("SELECT used FROM consent ORDER BY token").fetchall() == [(0,),(1,)]
    print(results)
```

```text
['new review required', 'unavailable', 'published', 'unavailable']
```

## Reading the result

Claiming A initially succeeds, then the revision predicate changes zero sheets and the transaction restores A's unused flag. An old revision must never be reused, so a stale approval cannot become valid again by accident. The successful B transaction consumes its gate. A replay cannot claim it twice.

The example uses SQLite 3.35 or later for RETURNING and assumes the reviewer identity and clock come from trusted infrastructure. Use immutable revision identifiers, retain explicit revocation and expiry events and enforce the current reviewer role. A local publication flag alone cannot provide exactly-once delivery to an unrelated service.

## Interview questions

### Should a changed audience need fresh approval?

Yes when it changes who receives the content. Bind the audience or its immutable version to the intent shown to the reviewer.

### What if the user rejects the change?

Record a terminal rejection for that proposal. A subsequent edit creates a new proposal and must not inherit approval.

### How should approval timeout be tested?

Check an instant before expiry, the exact boundary and an instant after it. The strict greater-than comparison treats the boundary as expired.

## Revision

Bind review to a stable intent, claim only current approvals and commit local effects together with consumption.
