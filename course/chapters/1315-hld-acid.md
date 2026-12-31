{"id": "hld-acid", "p": "system", "g": "Databases", "title": "ACID", "level": "Intermediate", "tags": ["Specify what survives an interrupted credit transfer", "Databases"], "prerequisites": "Transactions, constraints and log durability", "related": ["acid", "hld-db-replication"], "sources": {"PostgreSQL: Documentation: 19: 3.4. Transactions": "https://www.postgresql.org/docs/current/tutorial-transactions.html", "PostgreSQL: Documentation: 19: 13.2. Transaction Isolation": "https://www.postgresql.org/docs/current/transaction-iso.html", "PostgreSQL: Documentation: 19: 28.3. Write-Ahead Logging (WAL)": "https://www.postgresql.org/docs/current/wal-intro.html"}, "date": "2026-12-31"}

## Specify what survives an interrupted credit transfer

A project team allocates printing credits to members. Moving ten credits from one member to another should never create or destroy credits. A request can fail after debiting the source, while updating the recipient or after commit but before a response. Each failure tests a different part of the design. ACID organizes the guarantees expected from a database transaction.

Atomicity groups changes into one committed result or none. Consistency requires a correct transition between valid states. Define validity with constraints and application rules. Isolation determines what concurrent transactions may observe and how their effects interact. Durability concerns which committed effects survive failures covered by the database and storage configuration. These properties do not automatically include a notification sent to another service.

```dot
"Transfer" -> "Commit debit"
"Commit debit" -> "Process stops"
"Process stops" -> "Recipient unchanged"
```

## Enforce a conservation rule

Store `account(id,credits)` with nonnegative integer credits and `transfer(id,source,target,amount)` keyed by operation. `POST /transfers` checks that the member controls the source, verifies a positive amount and looks up the operation identity. Decrement only when enough credits remain. Credit exactly one recipient and record the transfer in the same transaction. A missing recipient must abort the debit. `GET /transfers/{id}` lets authorized participants recover a receipt after a lost response.

A nonnegative balance check alone cannot detect a missing credit. The transaction logic must conserve the total and avoid repeated effects under retries. Protect concurrent operations using the engine's supported locking or serializable execution and retry the entire decision after an eligible conflict. Verify durability settings against the failures the product promises to survive.

```dot
"Validate operation" -> "Open transaction"
"Open transaction" -> "Conditional debit"
"Conditional debit" -> "Credit recipient"
"Credit recipient" -> "Insert receipt"
"Insert receipt" -> "Commit together"
"Conditional debit" -> "Rollback" [label="failure"]
```

## Worked example

Start with 50 and 20 credits. A transfer of ten to an unknown recipient must leave total credits at 70. A valid transfer produces 40 and 30. An identical retry returns the stored result. Reopen the file to confirm that committed data remains after a normal close. This exercise does not simulate a power loss.

Suppose 100,000 transfers/day need a 160-byte receipt each. Retaining 365 days uses 5.84 GB before indexes. At 250 transfers/s peak and 400 bytes of response payload, outbound traffic is 100 KB/s. The write path needs two balance changes and a receipt per successful transfer plus indexes and logging.

## Implementation

Save as `hld-acid.py` and run `python hld-acid.py` with Python 3.11 or newer.

```python
import sqlite3
from pathlib import Path
from tempfile import TemporaryDirectory
from contextlib import closing

def move(db, key, source, target, amount):
    if amount <= 0 or source == target:
        raise ValueError("invalid instruction")
    with db:
        db.execute("BEGIN IMMEDIATE")
        old = db.execute("SELECT src,dst,n FROM transfer WHERE id=?", (key,)).fetchone()
        if old:
            return "replay" if old == (source,target,amount) else "conflict"
        if not db.execute("UPDATE account SET credits=credits-? WHERE id=? AND credits>=?",
                          (amount,source,amount)).rowcount:
            raise ValueError("source unavailable")
        if not db.execute("UPDATE account SET credits=credits+? WHERE id=?",
                          (amount,target)).rowcount:
            raise ValueError("unknown recipient")
        db.execute("INSERT INTO transfer VALUES(?,?,?,?)", (key,source,target,amount))
        return "committed"

with TemporaryDirectory() as folder:
    path = Path(folder) / "credits.db"
    with closing(sqlite3.connect(path)) as db:
        db.executescript("""
        CREATE TABLE account(id INTEGER PRIMARY KEY,credits INTEGER NOT NULL CHECK(credits>=0));
        CREATE TABLE transfer(id TEXT PRIMARY KEY,src INTEGER,dst INTEGER,n INTEGER);
        INSERT INTO account VALUES(1,50),(2,20);
        """)
        try:
            move(db,"bad",1,9,10)
        except ValueError as error:
            print(error)
        assert db.execute("SELECT sum(credits) FROM account").fetchone() == (70,)
        print(move(db,"t",1,2,10), move(db,"t",1,2,10))
    with closing(sqlite3.connect(path)) as db:
        print(db.execute("SELECT * FROM account ORDER BY id").fetchall())
        assert db.execute("SELECT count(*) FROM transfer").fetchone() == (1,)
```

```text
unknown recipient
committed replay
[(1, 40), (2, 30)]
```

## Reading the result

The connection context rolls back when an exception escapes. The failed instruction consumes no credits. The operation receipt handles the separate ambiguity of a lost reply. The file is temporary and removed after the test. Database constraints in this example assume a trusted caller supplies integer IDs and amounts. Enforce those types and authorization at an actual API boundary.

Each transfer performs a bounded number of indexed lookups and updates, typically logarithmic in row count. Hot accounts can serialize many operations. Monitor lock waits, aborts, commit latency and discrepancies between transfer history and balance totals. Include receipt and balance tables in the same backup and recovery exercise.

## Interview questions

### Does atomicity guarantee the arithmetic is correct?

It can atomically commit two wrong changes. Constraints, reviewed update logic and reconciliation tests must express the business invariant.

### Which property handles two simultaneous debits?

Isolation and the conditional balance update govern the interaction. The exact locking and retry behavior depends on the engine and isolation level. A prior unlocked read alone cannot reserve the credits.

### Does local durability cover a lost region?

Only if the configured persistence boundary includes a surviving copy with the required recovery guarantee. Define the permitted data loss and verify failover. A clean close and reopen test cannot establish that guarantee.

## Revision

Write the invariant first. Bind all necessary database effects to one transaction and give retried requests a durable identity.
