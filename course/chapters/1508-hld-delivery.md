{"id": "hld-delivery", "p": "system", "g": "Messaging", "title": "Delivery guarantees", "level": "Intermediate", "tags": ["Determine which effect survives a crash", "Messaging"], "prerequisites": "Acknowledgements, retries and database transactions", "related": ["hld-queues", "hld-kafka", "idempotency"], "sources": {"AWS · At-least-once delivery": "https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/standard-queues-at-least-once-delivery.html", "Apache Kafka · Design": "https://kafka.apache.org/41/design/design/", "sqlite3 — DB-API 2.0 interface for SQLite databases — Python 3.15.3 documentation": "https://docs.python.org/3/library/sqlite3.html"}, "date": "2027-01-01"}

## Determine which effect survives a crash

A competition awards five points for a verified submission. A worker updates a leaderboard and then acknowledges the message. A power failure between those steps leaves the score committed while the broker still sees outstanding work. Moving acknowledgement earlier closes that particular duplicate window but opens a loss window. The requirement is one durable award per verified submission even when delivery repeats.

At-most-once permits loss and avoids repeat attempts under the specified contract. At-least-once allows duplicates and relies on eventual successful retry within operational limits. Exactly-once claims require a named boundary. A processor may atomically commit consumed positions and produced records within one system while an external leaderboard remains outside that transaction. Ask which observable change the promise covers.

```dot
"Delivery" -> "Add points"
"Add points" -> "Crash before ack"
"Crash before ack" -> "Redelivery"
"Redelivery" -> "Add points"
```

## Make the receipt inseparable from the award

The producer submits `Award(eventId,student,points)` with a stable ID assigned once per business decision. A delivery tag may change with each retry. Validate the authorized issuer and compare repeated bodies. Use `processed(consumer,eventId,student,points)` with a unique key on consumer and event ID. In the same transaction insert the receipt and update `scores(student,total)`. Then acknowledge, including a verified duplicate after the original transaction has committed.

`GET /scores/{student}` reads the committed balance. A unique insert coordinates competing deliveries. A separate existence check followed by an unconditional update has a race. Writing a receipt before an unrelated external call has another failure window. Use a provider operation key and reconciliation for effects outside the database.

```dot
"Receive E" -> "One SQL transaction"
"One SQL transaction" -> "New receipt and score"
"One SQL transaction" -> "Matching receipt"
"New receipt and score" -> "Ack after commit"
"Matching receipt" -> "Ack after commit"
```

## Worked example

At 1,000 awards/s peak and 250 bytes each, raw traffic is 250 KB/s. Two percent single retries add 20 deliveries/s and 5 KB/s. At 100 distinct awards/s on average a 14-day replay horizon holds 120,960,000 receipts. Even 80 bytes per receipt takes 9.68 GB before indexes. The retry horizon changes the storage decision.

Inject one interruption inside the transaction, another immediately after commit and a final successful retry. The exception represents loss of the worker while the database remains available.

## Implementation

Save as `hld-delivery.py` and run `python hld-delivery.py` with Python 3.11 or newer.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE processed(consumer TEXT, event TEXT, student TEXT, points INTEGER,
 PRIMARY KEY(consumer,event));
CREATE TABLE scores(student TEXT PRIMARY KEY, total INTEGER);
""")

def handle(event, student, points, fail=""):
    with db:
        added = db.execute(
            "INSERT INTO processed VALUES('rank',?,?,?) ON CONFLICT DO NOTHING",
            (event, student, points)).rowcount
        if added:
            db.execute("""INSERT INTO scores VALUES(?,?)
              ON CONFLICT(student) DO UPDATE SET total=total+excluded.total""",
                       (student, points))
        else:
            old = db.execute("""SELECT student,points FROM processed
                WHERE consumer='rank' AND event=?""", (event,)).fetchone()
            if old != (student, points):
                raise ValueError("different award")
        if fail == "inside":
            raise ConnectionError("inside")
    if fail == "after":
        raise ConnectionError("after")
    return "ack"

for failure in ("inside", "after", ""):
    try:
        print(handle("verified-9", "A", 5, failure))
    except ConnectionError as error:
        print("interrupted", error)
    print(db.execute("SELECT * FROM scores").fetchall())
assert db.execute("SELECT total FROM scores").fetchone() == (5,)
try:
    handle("verified-9", "A", 50)
except ValueError as error:
    print(error)
```

```text
interrupted inside
[]
interrupted after
[('A', 5)]
ack
[('A', 5)]
different award
```

## Reading the result

The first exception rolls back both rows. The next leaves five points visible even though no acknowledgement returned. The last delivery recognizes the receipt and does no arithmetic. Reusing the same ID for 50 points is rejected. Lookups cost roughly logarithmic time in receipt and student counts with these indexes. One heavily updated student can still serialize transactions.

Track duplicate rate, payload conflicts, commit latency and unacknowledged age. Protect receipt data and restrict manual replay. Retain IDs through every supported redrive or enforce a permanent domain uniqueness rule on the award itself. A naturally idempotent replacement of a versioned total can be simpler when a trusted source already computes totals.

## Interview questions

### What happens if the receipt commits before the score?

A crash can leave a receipt that suppresses the only future attempt. Atomic rollback of both changes preserves the ability to retry.

### Why include a consumer name?

Independent score and badge applications each owe an effect. Sharing a global event-only receipt could cause the first application to suppress the other.

### Can a publisher generate a fresh event ID on every retry?

That defeats this deduplication boundary. Persist a stable decision ID or enforce a domain key such as competition plus submission plus award type.

## Revision

Mark the last durable action before every crash. Commit a receipt with the effect it protects and name the storage boundary of any exactly-once claim.
