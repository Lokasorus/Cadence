{"id": "hld-micro", "p": "system", "g": "Fundamentals", "title": "Microservices", "level": "Intermediate", "tags": ["Split fulfillment without losing an accepted order", "Fundamentals"], "prerequisites": "Transactions, queues and unique operation IDs", "related": ["hld-mono", "mc-pubsub", "idempotency"], "sources": {"Lewis and Fowler · Microservices": "https://martinfowler.com/articles/microservices.html", "Transactional outbox pattern - AWS Prescriptive Guidance": "https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html", "Timeouts, retries, and backoff with jitter | AWS Builder Center": "https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/"}, "date": "2026-12-31"}

## Split fulfillment without losing an accepted order

Consider a hypothetical shop where checkout is small but packing labels involve a slow warehouse integration. Warehouse engineers deploy changes every day and want to scale rendering separately. This gives a concrete reason to split fulfillment. Moving a function behind HTTP also introduces new outcomes. The remote process might commit the label request and then disappear before the caller sees the reply.

A microservice owns a business capability and can be released independently. It needs a durable contract and clear ownership of its data. Creating two deployments that both write the same internal order tables makes schema changes a joint release. Here Checkout owns the accepted order and Fulfillment owns the packing job. Checkout does not promise that a package has shipped.

## Replace the dual write

The tempting implementation saves an order and publishes a message next. A crash in between leaves an accepted order that nobody will pack. Reversing the order lets the warehouse act on a transaction that may roll back.

```dot
"Checkout" -> "Commit order"
"Commit order" -> "Crash window" -> "Publish event"
"Publish event" -> "Warehouse"
```

Instead commit `orders(id, owner, status)` and `outbox(event_id, order_id, sent)` together. A relay sends committed events and marks them sent after acknowledgement. Fulfillment stores a packing job uniquely keyed by order. Its consumer acknowledges only after that local write. `POST /orders` returns an accepted order ID. `GET /orders/{id}` returns the order state and a separately updated fulfillment state, which may initially be pending. Check ownership on reads and restrict event publishing to the ordering service.

```dot
"Checkout" -> "Orders + outbox"
"Orders + outbox" -> "Relay" -> "Durable topic"
"Durable topic" -> {"Worker A" "Worker B"}
"Worker A" -> "Unique packing jobs"
"Worker B" -> "Unique packing jobs"
```

## Worked example

Assume 50,000 orders daily and 40 orders per second at peak. A 500-byte event needs 20 KB/s at peak and 25 MB per day before replication. A ten-minute worker outage at that peak builds a backlog of 24,000 messages. If recovery capacity is 60 messages per second and new traffic stays at 40, only 20 per second are available for recovery. Draining takes 1,200 seconds.

The following two independent SQLite databases represent different transaction boundaries. A relay delivers a committed event twice because it misses the first acknowledgement. The consumer must commit exactly one packing job.

## Implementation

Save as `hld-micro.py` and run `python hld-micro.py` with Python 3.11 or newer.

```python
import sqlite3

shop = sqlite3.connect(":memory:")
warehouse = sqlite3.connect(":memory:")
shop.executescript("""
CREATE TABLE orders(id INTEGER PRIMARY KEY,owner TEXT,status TEXT);
CREATE TABLE outbox(event INTEGER PRIMARY KEY,ord INTEGER,sent INTEGER);
""")
warehouse.execute("CREATE TABLE jobs(ord INTEGER PRIMARY KEY,state TEXT)")

def accept(order, owner):
    with shop:
        shop.execute("INSERT INTO orders VALUES(?,?,'accepted')", (order, owner))
        shop.execute("INSERT INTO outbox VALUES(?,?,0)", (order, order))

def relay(lose_ack):
    batch = shop.execute("SELECT event,ord FROM outbox WHERE sent=0").fetchall()
    for event, order in batch:
        with warehouse:
            result = warehouse.execute(
                "INSERT INTO jobs VALUES(?,'pending') ON CONFLICT(ord) DO NOTHING",
                (order,))
        print("created", result.rowcount)
        if not lose_ack:
            with shop:
                shop.execute("UPDATE outbox SET sent=1 WHERE event=?", (event,))

accept(72, "N")
relay(True)
relay(False)
relay(False)
assert shop.execute("SELECT sent FROM outbox").fetchone() == (1,)
print(warehouse.execute("SELECT * FROM jobs").fetchall())
print("drain seconds", 40 * 600 // (60 - 40))
```

```text
created 1
created 0
[(72, 'pending')]
drain seconds 1200
```

## Reading the result

The first delivery inserts a job, the second conflicts harmlessly and the third relay finds no pending work. This example uses one event type per order. Real event IDs must distinguish several transitions for the same order. Publishing through a broker replaces the direct function call but preserves the acknowledgement gap.

Scanning the full outbox costs O(n) and materializing pending rows uses O(p) memory. Index pending events and claim bounded batches in production. A unique job insert costs O(log j) for j jobs. The fixture assumes unique order submissions. A public endpoint additionally needs a client retry key. Monitor oldest pending age, duplicate deliveries and orders missing a corresponding packing status. Quarantine unprocessable schema versions with enough metadata to replay after repair.

## Interview questions

### Why can the API return before packing?

The contract promises durable acceptance. A pending state exposes the remaining work. A product that promises immediate warehouse reservation needs a stronger protocol or a different boundary.

### What does the outbox actually guarantee?

An accepted order and the obligation to notify are committed together. A functioning relay must still deliver that obligation. A lost acknowledgement can duplicate delivery.

### Can a unique job prevent two physical shipments?

It prevents duplicate job rows. A worker can still lose a carrier receipt after purchasing a label. Use stable carrier request identities, reconcile receipts and make physical dispatch a separately tracked transition.

## Revision

Separate ownership creates a new failure boundary. Persist the obligation at its source and make the receiving operation safe to repeat.
