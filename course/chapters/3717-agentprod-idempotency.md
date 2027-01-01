{"id": "agentprod-idempotency", "p": "ai", "g": "Agentic AI", "title": "Idempotency", "level": "Advanced", "tags": ["Give repeated submissions one durable business effect", "Production"], "prerequisites": "Transactions, retries and operation keys", "related": ["agentprod-recovery", "agentprod-durable", "tool-retries"], "sources": {"AWS · Making retries safe with idempotent APIs": "https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/", "AWS · Timeouts, retries, and backoff with jitter": "https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/", "Microservices.io · Transactional outbox": "https://microservices.io/patterns/data/transactional-outbox.html"}, "date": "2027-01-01", "module": "Production"}

## Give repeated submissions one durable business effect

An assistant awards study credits for completing a lesson. A retry should return the original receipt, even if the learner has since earned more credits. Reading the current balance after every request would return inconsistent receipts. Repeating the increment would be worse because it changes the account twice.

An operation key identifies one intended action. Scope it to the principal and operation type. Bind it to the normalized business arguments and store the original response. A matching repeat returns that response. The same key with changed parameters indicates a conflict and must not silently reuse the earlier result.

## Protect the check and the effect together

A lookup followed by a write outside a transaction allows two callers to observe an unused key. Place uniqueness enforcement, the business update and receipt storage inside a common atomic boundary. In SQLite a short immediate write transaction serializes writers and prevents a second writer from passing the same check concurrently.

A transport key cannot express every domain constraint. If only one award is permitted per lesson regardless of request ID, model a separate unique achievement identity. Otherwise a client could accidentally obtain two awards with two different valid keys.

```dot
"principal and operation key" -> "read receipt"
"read receipt" -> "compare intent" [label="exists"]
"compare intent" -> "replay or reject"
"read receipt" -> "apply credit" [label="new"]
"apply credit" -> "store receipt and commit"
```

## Worked example

Award two increments, then replay the first key after the balance has changed. Two independent database connections also submit the same new key using a thread pool. The balance must reflect one increment and both callers must see the same response.

## Implementation

Save as `agentprod-idempotency.py` and run `python agentprod-idempotency.py` with Python 3.11 or newer.

```python
import sqlite3
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory

def credit(path, user, key, amount):
    if type(amount) is not int or amount <= 0:
        raise ValueError("invalid amount")
    with closing(sqlite3.connect(path, timeout=5)) as db, db:
        db.execute("BEGIN IMMEDIATE")
        old = db.execute("SELECT amount,result FROM receipts "
                         "WHERE user=? AND token=?", (user,key)).fetchone()
        if old:
            if old[0] != amount:
                raise ValueError("key reused")
            return old[1]
        db.execute("INSERT OR IGNORE INTO accounts VALUES(?,0)", (user,))
        db.execute("UPDATE accounts SET total=total+? WHERE user=?", (amount,user))
        total, = db.execute("SELECT total FROM accounts WHERE user=?", (user,)).fetchone()
        db.execute("INSERT INTO receipts VALUES(?,?,?,?)", (user,key,amount,total))
        return total

with TemporaryDirectory() as folder:
    path = Path(folder) / "credits.db"
    with closing(sqlite3.connect(path)) as db:
        db.executescript("""
          CREATE TABLE accounts(user TEXT PRIMARY KEY,total INT);
          CREATE TABLE receipts(user TEXT,token TEXT,amount INT,result INT,
                                PRIMARY KEY(user,token));
        """)
    assert credit(path,"A","one",4) == 4
    assert credit(path,"A","two",2) == 6
    print("replay", credit(path,"A","one",4))
    with ThreadPoolExecutor(2) as pool:
        results = list(pool.map(lambda _: credit(path,"A","three",3), range(2)))
    assert results == [9,9]
    print(results)
    try:
        credit(path,"A","one",5)
    except ValueError as e:
        print(e)
    else:
        raise AssertionError()
    assert credit(path,"B","one",2) == 2
```

```text
replay 4
[9, 9]
key reused
```

## Reading the result

The old receipt still says four after the second award. Both parallel calls return nine. The second principal has an independent namespace. The table serves only one operation type, so the key includes user and token. A shared receipt table would also include the operation type.

The write lock deliberately trades throughput for a simple local consistency boundary. A larger deployment can use row-level concurrency and unique constraints. Retain receipts beyond the maximum redelivery period and choose a policy for very late retries. The amount in this fixture comes from a trusted rule, never a model-controlled award decision.

## Interview questions

### Why avoid deduplicating solely by amount?

Two equal amounts can represent distinct intended increments. Only the caller's stable operation identity expresses which one is a retry.

### What happens if the process exits before commit?

The database rolls back the incomplete transaction. A retry can safely perform the update because no committed receipt or increment survives.

### What if the receipt expires?

A late replay might become a new request. Use longer retention, explicit expiry rejection or a durable business-level uniqueness rule.

## Revision

Scope the operation key, compare intent and store the original receipt atomically with its effect.
