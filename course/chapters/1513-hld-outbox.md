{"id": "hld-outbox", "p": "system", "g": "Messaging", "title": "Transactional outbox", "level": "Advanced", "tags": ["Close the gap between a database commit and event publication", "Messaging"], "prerequisites": "SQL transactions, retries and duplicate effects", "related": ["hld-delivery", "hld-eda", "hld-saga"], "sources": {"Microservices.io · Transactional outbox": "https://microservices.io/patterns/data/transactional-outbox.html", "Transactional outbox pattern - AWS Prescriptive Guidance": "https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html", "sqlite3 — DB-API 2.0 interface for SQLite databases — Python 3.15.3 documentation": "https://docs.python.org/3/library/sqlite3.html"}, "date": "2027-01-01"}

## Close the gap between a database commit and event publication

A student reserves a locker. The database commits, then the service crashes before sending the pickup notification. The locker is occupied but the notification system knows nothing. Reversing the two writes can send an email for a reservation that subsequently rolls back. These are two different durability decisions. Retrying a function in memory cannot recover work that was never recorded.

A transactional outbox records the business update and the obligation to publish in one local transaction. A relay finds committed obligations, sends them to a broker and records confirmation. The API can return once the transaction commits if its promise is reservation plus eventual notification. If notification has a deadline, monitor that as a separate service objective.

```dot
"Reserve" -> "Commit locker"
"Commit locker" -> "Process exits"
"Process exits" -> "Event missing"
```

## Follow one event through three commits

`POST /lockers/L/claims` authenticates the user, accepts an operation ID and conditionally creates `claim(locker,operation,owner)`. Insert `outbox(eventId,aggregate,sequence,payload,sentAt)` using the same database connection and transaction. A retry with the same operation returns the existing claim after verifying its body. `GET /claims/{operation}` can distinguish a durable claim from a broker confirmation and a later receipt.

A polling relay claims pending rows in small batches with expiring ownership, publishes outside the database lock, then conditionally marks confirmed rows. An alternative tails the transaction log using change data capture. Either relay can lose its position after a successful publish. Use a stable event ID at the destination and apply a receipt in the same transaction as each local effect. Broker confirmation says nothing about email delivery.

```dot
"Local transaction" -> "Claim row"
"Local transaction" -> "Outbox row"
"Outbox row" -> "Relay"
"Relay" -> "Broker" [label="stable ID"]
"Broker" -> "Mark sent" [label="confirm"]
"Broker" -> "Consumer receipt"
```

## Worked example

At a peak of 350 claims/s with 900-byte events, publication uses 315 KB/s. A 30-minute outage creates 630,000 pending rows and 567 MB of payload. After recovery, a 700/s relay drains that backlog in 30 minutes while claims continue at peak. Size indexes, free disk and retention for retries and operational delays.

The example has one relay, a list representing confirmed broker deliveries and a unique pickup task as the destination. A crash after the first publication leaves a retryable outbox row. A second claim for the same locker must never create an event.

## Implementation

Save as `hld-outbox.py` and run `python hld-outbox.py` with Python 3.11 or newer.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE claims(locker TEXT PRIMARY KEY, op TEXT UNIQUE, owner TEXT);
CREATE TABLE outbox(op TEXT PRIMARY KEY, locker TEXT, sent INTEGER DEFAULT 0);
CREATE TABLE pickup(op TEXT PRIMARY KEY, locker TEXT);
""")
deliveries = []

def claim(locker, op, owner):
    with db:
        prior = db.execute("SELECT locker,owner FROM claims WHERE op=?", (op,)).fetchone()
        if prior:
            if prior != (locker, owner):
                raise ValueError("operation mismatch")
            return
        db.execute("INSERT INTO claims VALUES(?,?,?)", (locker, op, owner))
        db.execute("INSERT INTO outbox(op,locker) VALUES(?,?)", (op, locker))

def relay(crash=False):
    pending = db.execute("SELECT op,locker FROM outbox WHERE sent=0 ORDER BY rowid")
    for op, locker in pending.fetchall():
        deliveries.append((op, locker))
        if crash:
            return
        with db:
            db.execute("UPDATE outbox SET sent=1 WHERE op=?", (op,))

claim("L4", "r1", "A")
claim("L4", "r1", "A")
try:
    claim("L4", "r2", "B")
except sqlite3.IntegrityError:
    print("occupied")
relay(True)
relay()
relay()
with db:
    db.executemany("INSERT OR IGNORE INTO pickup VALUES(?,?)", deliveries)
tasks = db.execute("SELECT * FROM pickup").fetchall()
assert deliveries == [("r1", "L4")] * 2 and tasks == deliveries[:1]
print("published", deliveries)
print("tasks", tasks)
```

```text
occupied
published [('r1', 'L4'), ('r1', 'L4')]
tasks [('r1', 'L4')]
```

## Reading the result

The conflicting claim fails before an event exists. The interrupted send is repeated with r1. Once marked, the row disappears from the relay query. The unique task absorbs both deliveries. The example scans the outbox. A production partial index over pending records can avoid scanning sent history. Batch processing costs at least linear work in returned rows.

For ordered updates, partition by locker and keep later sequences behind an unconfirmed predecessor. Alert on oldest pending age, disk growth and per-key blockages. Minimize payloads, authorize publishers and remove sent records after a defined reconciliation window. A database-backed work queue can replace the broker if all consumers share one store and require no independent subscriptions.

## Interview questions

### Why avoid calling a broker while holding the SQL transaction open?

Network latency extends lock duration. If the broker accepts and the transaction later aborts, the event still escaped.

### Why not mark sent before publishing?

A crash between those actions removes the only retry signal. Marking after confirmation deliberately leaves a duplicate window that consumers can handle.

### What if two relays recover the same expired claim?

Fence ownership when updating relay state and keep the event ID unchanged. A stale relay may already have published, so downstream uniqueness remains necessary.

## Revision

Commit the obligation with the business change. Confirm transport separately and deduplicate effects at each destination. Monitor pending age as a user-visible delay.
