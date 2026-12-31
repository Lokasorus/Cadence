{"id": "case-payments", "p": "system", "g": "Case studies", "title": "Payments", "level": "Advanced", "tags": ["Reconcile a payment after a lost confirmation", "Case studies"], "prerequisites": "Database transactions, idempotency and asynchronous reconciliation", "related": ["case-amazon", "hld-delivery", "hld-outbox"], "sources": {"Stripe · Idempotent requests": "https://docs.stripe.com/api/idempotent_requests", "Microservices.io · Transactional outbox": "https://microservices.io/patterns/data/transactional-outbox.html", "sqlite3 — DB-API 2.0 interface for SQLite databases — Python 3.15.3 documentation": "https://docs.python.org/3/library/sqlite3.html"}, "date": "2027-01-01"}

## Reconcile a payment after a lost confirmation

A student pays for an exam registration. The payment page stops responding after submission. The application has no result, but the provider may already have completed the transaction. Repeating the charge under a fresh reference or immediately declaring failure creates an avoidable risk of duplicate payment or a registration without a consistent receipt.

This hypothetical design is an offline software engineering exercise with integer test units. It uses no payment credentials, account data or live transactions. The focus is operation identity, recovery and a balanced internal journal. Real integration requires the provider's approved client, verified notifications, applicable accounting policies and a separate settlement reconciliation process.

```dot
"Create payment" -> "Provider completes"
"Provider completes" -> "Response lost"
"Response lost" -> "Client uncertain"
"Client uncertain" -> "Fresh request risks duplicate"
```

## Give attempts, events and accounting effects different keys

`POST /registrations/R/payment` checks ownership and obtains the expected amount and currency from the order. Store `payment(id,registration,amount,currency,status,providerRef)` under a stable operation key with a matching request fingerprint. Commit a pending request before dispatch. A worker sends the same supported provider idempotency key on permitted retries and records any provider reference. Limit retries to the provider's documented retention and operation rules.

Incoming provider notifications need authenticity and account checks before application. Correlate verified provider reference, amount, currency and expected order. Record `event(provider,eventId)` to reject repeated notifications. Two different notifications may still report the same payment. Enforce a second uniqueness boundary on the payment's posting and registration effect. A client redirect alone cannot authorize fulfillment.

`GET /payments/P` returns pending until a trusted outcome arrives. Reconcile long-lived unknowns against the authorized provider record. On confirmation insert a balanced journal and a fulfillment obligation in one transaction. Refunds are separate compensating entries with their own identities. Preserving the original history makes discrepancies explainable.

```dot
"Pending payment" -> "Provider operation"
"Provider operation" -> "Unknown after timeout"
"Unknown after timeout" -> "Reconcile"
"Verified event" -> "Reconcile"
"Reconcile" -> "One journal posting"
"One journal posting" -> "Registration ready"
```

## Worked example

Assume 800 payments/s peak and up to three 1 KB status events per payment. Inbound event payload can reach 2.4 MB/s. At an average 50 completed payments/s with two 120-byte journal legs per payment, one day requires about 1.04 GB of journal payload. If 0.5% of requests become ambiguous at peak and stay unresolved for 60 seconds, about 240 concurrent investigations are expected.

The local program starts after verification with one pending order and a known provider reference. It applies a mismatched amount, a valid confirmation, a repeated event and another event for the same effect. The journal signs are a simplified pair of equal and opposite test amounts.

## Implementation

Save as `case-payments.py` and run `python case-payments.py` with Python 3.11 or newer.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE payment(id TEXT PRIMARY KEY,ref TEXT UNIQUE,units INT,currency TEXT,state TEXT);
INSERT INTO payment VALUES('P7','test-ref',1250,'TEST','pending');
CREATE TABLE receipt(event TEXT PRIMARY KEY,payment TEXT);
CREATE TABLE journal(payment TEXT,account TEXT,delta INT,PRIMARY KEY(payment,account));
CREATE TABLE fulfill(payment TEXT PRIMARY KEY);
""")

def verified_success(event, ref, units, currency):
    with db:
        db.execute("BEGIN IMMEDIATE")
        row = db.execute("SELECT id,units,currency FROM payment WHERE ref=?", (ref,)).fetchone()
        if not row or row[1:] != (units, currency):
            return "review"
        key = row[0]
        prior = db.execute("SELECT payment FROM receipt WHERE event=?", (event,)).fetchone()
        if prior:
            return "repeat" if prior == (key,) else "review"
        db.execute("INSERT INTO receipt VALUES(?,?)", (event, key))
        if not db.execute("""UPDATE payment SET state='confirmed'
           WHERE id=? AND state='pending'""", (key,)).rowcount:
            return "already posted"
        db.executemany("INSERT INTO journal VALUES(?,?,?)",
                       [(key, "clearing", units), (key, "registration", -units)])
        db.execute("INSERT INTO fulfill VALUES(?)", (key,))
        return "posted"

for event, amount in [("bad", 100), ("e1", 1250), ("e1", 1250), ("e2", 1250)]:
    print(verified_success(event, "test-ref", amount, "TEST"))
assert db.execute("SELECT count(*),sum(delta) FROM journal").fetchone() == (2, 0)
assert db.execute("SELECT count(*) FROM fulfill").fetchone() == (1,)
print("balanced once")
```

```text
review
posted
repeat
already posted
balanced once
```

## Reading the result

The mismatched amount cannot post. Repeated e1 is caught by the event key. New e2 is recorded but sees an already confirmed payment and creates no second journal. Indexes keep lookup cost roughly logarithmic in records. Each successful transition writes a bounded number of rows.

Monitor pending age, mismatches, duplicate provider references and settlement differences. Avoid storing sensitive payment instruments or raw webhook contents in diagnostic logs. Reconcile separate failure and reversal states explicitly. A balanced journal proves arithmetic consistency only. Independent reconciliation confirms the external result.

## Interview questions

### Why keep the payment pending after a timeout?

The operation may have reached the provider. Only authoritative evidence can distinguish a completed action from one that never happened.

### Does a unique provider event ID prevent duplicate fulfillment?

Several distinct events can refer to one payment. Make the order transition and fulfillment record independently unique for that payment.

### How should a confirmed payment later refunded be represented?

Retain the original posting, record a separately identified compensating transaction and reconcile the external refund before marking the refund complete.

## Revision

Record the operation before dispatch, verify the authoritative outcome and enforce uniqueness at both event and effect boundaries. Reconcile external settlement independently.
