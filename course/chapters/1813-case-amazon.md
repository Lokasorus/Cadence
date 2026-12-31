{"id": "case-amazon", "p": "system", "g": "Case studies", "title": "Amazon", "level": "Advanced", "tags": ["Reserve inventory before making a checkout promise", "Case studies"], "prerequisites": "Transactions, sagas, reservations and outboxes", "related": ["hld-saga", "hld-outbox", "hld-delivery"], "sources": {"DynamoDB · Concurrent updates": "https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/BestPractices_ImplementingVersionControl.html", "Stripe · Idempotent requests": "https://docs.stripe.com/api/idempotent_requests", "Microservices.io · Transactional outbox": "https://microservices.io/patterns/data/transactional-outbox.html"}, "date": "2027-01-01"}

## Reserve inventory before making a checkout promise

A shopper adds the final copy of a textbook to a cart. Another shopper has the same item in a different cart. At checkout the payment provider may accept a request even when the response never reaches the store. Treating a timeout as a decline could release the unit to the second shopper after the first has already paid.

This hypothetical Amazon-style marketplace case focuses on one seller, one SKU and one fulfillment location. Public references describe conditional data changes, payment operation identities and outbox delivery. The proposed workflow and scale are illustrative. Catalog ranking, warehouse optimization and taxation are separate problems. A successful cart addition is only an expression of intent.

```dot
"Shopper A" -> "Reads one left"
"Shopper B" -> "Reads one left"
"Reads one left" -> "Two payment attempts"
"Two payment attempts" -> "One item to ship"
```

## Represent uncertainty as a durable order state

`POST /orders` verifies the shopper, obtains an authoritative price quote and accepts a unique request key. Store `order(id,buyer,sku,price,state)` and conditionally decrease `stock(sku,available)` when available is positive. Record the payment obligation alongside that reservation. A retry must match the original request and return its existing order. Never trust a browser-supplied total.

A worker requests payment using a stable operation ID. A definitive success transitions the order to confirmed and records a single fulfillment obligation. A definitive decline releases the held unit once. An ambiguous timeout moves the order to review. `GET /orders/{id}` returns that pending result to the authorized shopper. Query the provider's authorized status or process verified notifications to reconcile it. Expiration while payment remains uncertain needs an explicit policy for a later success, such as a compensating refund.

Inventory can partition by SKU and location. Orders can partition by buyer. If those records cannot share a transaction, use a reservation service with idempotent commands and durable saga progress. A cached product page can remain eventually consistent because checkout rechecks the quantity.

```dot
"Checkout" -> "Conditional stock hold"
"Conditional stock hold" -> "Payment request"
"Payment request" -> "Confirmed" [label="success"]
"Payment request" -> "Release once" [label="decline"]
"Payment request" -> "Review" [label="unknown"]
"Review" -> "Confirmed" [label="verified"]
```

## Worked example

Assume 4,000 checkout starts/s peak and a 90-second average hold during steady peak demand. About 360,000 holds can coexist. At 250 bytes each that is 90 MB of live hold records. A 1.5 KB order request at peak uses 6 MB/s. At 500 orders/s average, 1 KB per durable order adds 43.2 GB/day before line items and indexes. A hot SKU can serialize thousands of contenders on one row.

The example uses SQLite as a single transactional authority. Each ID represents one immutable single-SKU request from an already authenticated buyer. The external payment outcomes are fixtures. It tests timeout, duplicate success, a conflicting order and a repeated decline.

## Implementation

Save as `case-amazon.py` and run `python case-amazon.py` with Python 3.11 or newer.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE stock(n INTEGER CHECK(n>=0));
INSERT INTO stock VALUES(1);
CREATE TABLE orders(id TEXT PRIMARY KEY, state TEXT);
CREATE TABLE ship(id TEXT PRIMARY KEY);
""")

def reserve(key):
    with db:
        db.execute("BEGIN IMMEDIATE")
        old = db.execute("SELECT state FROM orders WHERE id=?", (key,)).fetchone()
        if old:
            return old[0]
        if not db.execute("UPDATE stock SET n=n-1 WHERE n>0").rowcount:
            return "sold out"
        db.execute("INSERT INTO orders VALUES(?,'held')", (key,))
        return "held"

def outcome(key, result):
    if result not in {"review", "confirmed", "declined"}:
        raise ValueError("unknown outcome")
    with db:
        changed = db.execute("""UPDATE orders SET state=?
           WHERE id=? AND state IN ('held','review')""", (result, key)).rowcount
        if changed and result == "confirmed":
            db.execute("INSERT INTO ship VALUES(?)", (key,))
        if changed and result == "declined":
            db.execute("UPDATE stock SET n=n+1")

assert reserve("A") == "held"
outcome("A", "review")
print(reserve("A"), reserve("B"))
outcome("A", "declined")
outcome("A", "declined")
assert db.execute("SELECT n FROM stock").fetchone() == (1,)
print(reserve("B"))
outcome("B", "review")
outcome("B", "confirmed")
outcome("B", "confirmed")
print(db.execute("SELECT * FROM ship").fetchall())
assert reserve("C") == "sold out"
```

```text
review sold out
held
[('B',)]
```

## Reading the result

A's unknown result retains the item. The verified decline returns one unit despite repeating. B then obtains it and creates one shipment despite duplicate confirmation. The fixture assumes a trusted final outcome. Conflicting final events warrant reconciliation. Indexed order checks cost roughly logarithmic time while the single stock row serializes available quantity.

Monitor unresolved payment age, negative inventory violations and confirmed orders without fulfillment receipts. Minimize stored payment data and restrict access by order owner. A single-store transaction is simpler when volume and placement allow it. Multi-location checkout needs explicit partial fulfillment and compensation rules.

## Interview questions

### Why avoid holding a database lock during the payment call?

Network delays extend contention and the two systems still cannot commit atomically. A durable reservation gives the worker a recoverable boundary.

### When is releasing the reservation safe?

A known decline or confirmed cancellation can release it. An unverified timeout needs a reconciliation or a clearly defined compensation policy first.

### How would you support a basket containing several SKUs?

Acquire local rows in deterministic order in one transaction when possible. Across locations, reserve each line under a saga and release earlier holds if the promised basket cannot be completed.

## Revision

Authorize and price on the server, reserve once and record uncertain outcomes. Fulfillment and release must each be guarded by a valid order transition.
