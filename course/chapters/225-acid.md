{"id": "acid", "p": "book", "g": "DBMS", "title": "Transactions and ACID", "level": "Intermediate", "tags": ["Transferring credits without losing them", "DBMS"], "prerequisites": "Database updates and failure handling", "related": ["concurrency", "recovery"], "sources": {"ACID Properties in DBMS - GeeksforGeeks": "https://www.geeksforgeeks.org/dbms/acid-properties-in-dbms/", "sqlite3 — DB-API 2.0 interface for SQLite databases — Python 3.15.3 documentation": "https://docs.python.org/3/library/sqlite3.html", "PostgreSQL: Documentation: 19: 28.3. Write-Ahead Logging (WAL)": "https://www.postgresql.org/docs/current/wal-intro.html"}, "date": "2026-12-31"}

## Transferring credits without losing them

A study group transfers twenty credits from one member to another. A crash between debit and credit can destroy value. A concurrent reader could also see a transient balance if intermediate changes were published independently. A transaction gives related changes one commit decision.

Atomicity removes partial effects on rollback. Consistency requires the transaction and constraints to preserve declared business invariants. Isolation determines how transactions interact while overlapping. Durability concerns which committed changes survive failure under the configured storage guarantees. None of these properties supplies a missing business rule automatically.

The transfer must reject invalid amounts, missing accounts and insufficient funds. Use a conditional debit and verify both affected-row counts. If the second update finds no destination, raise an exception before leaving the transaction.

```dot
"Begin" -> "Conditional debit" -> "Credit destination"
"Credit destination" -> "Commit"
{"Conditional debit" "Credit destination"} -> "Rollback on failure"
```

## Worked example

Start with balances 60 and 10. First send 20 to missing member 9. The debit runs but the credit affects zero rows. Rollback must restore both balances. Then send the same amount to member 2. The final balances must be 40 and 30 with the original total 70.

## Implementation

Save as `acid.py` and run `python acid.py` with Python 3.11 or newer.

```python
import sqlite3
db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE member(id INTEGER PRIMARY KEY, credits INTEGER NOT NULL CHECK(credits>=0));
INSERT INTO member VALUES(1,60),(2,10);
""")
def transfer(src,dst,n):
    if n <= 0 or src == dst:
        raise ValueError("bad transfer")
    with db:
        debit = db.execute("UPDATE member SET credits=credits-? WHERE id=? AND credits>=?",
                           (n,src,n))
        if debit.rowcount != 1:
            raise ValueError("unfunded")
        credit = db.execute("UPDATE member SET credits=credits+? WHERE id=?",(n,dst))
        if credit.rowcount != 1:
            raise LookupError("missing destination")

def balances():
    return [r[0] for r in db.execute("SELECT credits FROM member ORDER BY id")]
try:
    transfer(1,9,20)
except LookupError:
    print("rolled back",balances())
assert balances() == [60,10]
transfer(1,2,20)
print("committed",balances())
assert balances()==[40,30] and sum(balances())==70
db.close()
```

```text
rolled back [60, 10]
committed [40, 30]
```

## Reading the result

The exception escapes the context manager before it is caught, triggering rollback. Catching it inside and returning normally could commit the debit. Two indexed updates are small relative to potential lock waits and durable log flushes. The in-memory example verifies rollback semantics. It cannot demonstrate persistence after power loss.

## A second case · ACID and rollback

A transaction bundles changes behind a commit decision. Atomicity prevents partial success. Consistency relies on preserving declared constraints and business invariants. Isolation governs what overlapping operations can observe, and durability protects an acknowledged commit under the database’s configured failure assumptions.

Transfer 35 from accounts holding 100 and 40. The intermediate debit leaves 65 and 40, totaling 105. A committed credit produces 65 and 75, totaling 140. A rollback restores 100 and 40, also totaling 140.

Checking only the combined total cannot distinguish a successful transfer from rollback. Verify both individual balances and record a unique transfer identifier.

## Interview questions

### Why not rely on CHECK credits >= 0 alone?

Both balances could be nonnegative after a missing credit. The cross-row conservation rule requires a correctly formed transaction too.

### What if a client times out during commit?

The outcome is ambiguous. Store a unique transfer ID and its result atomically with the updates, then reconcile by that ID before repeating the effect.

### Does isolation always mean serial execution?

Several isolation levels allow observations that serializable execution excludes. Choose the level and locking strategy from the invariant you must protect.

## Revision

Write the invariant, failure boundaries and commit point. Test rollback after a successful first mutation and a failed second one.
