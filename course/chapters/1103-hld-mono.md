{"id": "hld-mono", "p": "system", "g": "Fundamentals", "title": "Monoliths", "level": "Beginner", "tags": ["Keep a checkout transaction local while the team is small", "Fundamentals"], "prerequisites": "Database transactions and module interfaces", "related": ["hld-design", "mc-inventory"], "sources": {"Martin Fowler · Monolith First": "https://martinfowler.com/bliki/MonolithFirst.html", "Lewis and Fowler · Microservices": "https://martinfowler.com/articles/microservices.html", "sqlite3 — DB-API 2.0 interface for SQLite databases — Python 3.15.3 documentation": "https://docs.python.org/3/library/sqlite3.html"}, "date": "2026-12-31"}

## Keep a checkout transaction local while the team is small

A store has three developers, one release pipeline and a catalog that changes daily. A checkout must reduce available stock and create an order together. A monolith packages these capabilities into one deployable application. It can still have clear internal boundaries and run many identical copies. The cost appears when modules share assumptions that make every change require a coordinated release.

Compare a handler that directly edits every table with an application service that calls Inventory.reserve and Orders.record. Both can use one database connection. The second design gives each module one public operation and makes each responsible for its own persistence. The coordinator owns the transaction. If either module commits independently, failure in the second step can strand the first.

## Draw the deployment boundary

Expose `POST /orders` with an authenticated customer, client request ID and stock item. Store stock by SKU with a nonnegative count. Store orders by customer and request ID with the SKU. A retry with the same payload returns the existing order. A mismatched SKU is a conflict. `GET /orders/{request}` reads only that customer's order. The first deployment runs both modules inside one process.

```dot
"Customer" -> "Checkout handler"
"Checkout handler" -> {"Inventory module" "Orders module"}
"Inventory module" -> "One transaction"
"Orders module" -> "One transaction"
```

If the web tier becomes busy, remove in-process session dependence and run multiple copies behind a balancer. Each copy still contains both modules. This scales the entire application as a unit. Put slow receipt generation behind a durable outbox if its latency affects checkout. Do not introduce a separate stock service solely to run another application copy.

```dot
"Balancer" -> {"App copy A" "App copy B"}
"App copy A" -> "Shared database"
"App copy B" -> "Shared database"
"Shared database" -> "Receipt outbox" -> "Worker"
```

## Worked example

Assume 20,000 orders a day, with 30% arriving in five minutes. That is 20 orders per second during the surge. At 2 KB per response allow 40 KB/s of checkout response payload. At 600 bytes per order, a year of orders uses 4.38 GB before indexes. If one replica sustains 15 checkouts per second at the latency target, two cover the surge and three preserve that capacity after losing one. The shared database still has to sustain the entire write stream.

Inject a failure between reservation and insertion. Stock starts at two. An interrupted attempt must leave it at two. Retry successfully and replay the same operation. Final stock must be one.

## Implementation

Save as `hld-mono.py` and run `python hld-mono.py` with Python 3.11 or newer.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE stock(sku TEXT PRIMARY KEY, qty INTEGER CHECK(qty>=0));
CREATE TABLE orders(owner TEXT, req TEXT, sku TEXT, PRIMARY KEY(owner,req));
INSERT INTO stock VALUES('pen',2);
""")

def reserve(tx, sku):
    change = tx.execute("UPDATE stock SET qty=qty-1 WHERE sku=? AND qty>0", (sku,))
    if not change.rowcount:
        raise ValueError("unavailable")

def record(tx, owner, req, sku):
    tx.execute("INSERT INTO orders VALUES(?,?,?)", (owner, req, sku))

def checkout(owner, req, sku, fail=False):
    with db as tx:
        tx.execute("BEGIN IMMEDIATE")
        prior = tx.execute("SELECT sku FROM orders WHERE owner=? AND req=?",
                           (owner, req)).fetchone()
        if prior:
            return "replay" if prior[0] == sku else "conflict"
        reserve(tx, sku)
        if fail:
            raise RuntimeError("interrupted")
        record(tx, owner, req, sku)
        return "created"

try:
    checkout("A", "r1", "pen", True)
except RuntimeError:
    print("rolled back", db.execute("SELECT qty FROM stock").fetchone()[0])
print(checkout("A", "r1", "pen"), checkout("A", "r1", "pen"))
assert checkout("A", "r1", "book") == "conflict"
print(db.execute("SELECT qty FROM stock").fetchone()[0])
```

```text
rolled back 2
created replay
1
```

## Reading the result

The exception escapes the transaction context, triggering rollback. Catching it inside the transaction and returning an ordinary error could commit a partial change. The second successful call reads a receipt and skips inventory. Indexed lookups are O(log n) in table size plus lock waits. A local function call can still block on the database. Profile query latency and row contention before moving modules across a network.

A single release simplifies rollback of code but leaves a shared failure domain. Ship additive schema changes first so the previous release can still run. Limit access to administrative operations, trace failures by module and test rollback with the new schema. Local rollback cannot unsend an email. Persist an event in the transaction and let a retryable worker handle external effects.

## Interview questions

### Is a monolith limited to one machine?

A deployment unit can have many running instances. Moving sessions and files to shared durable storage lets a request reach any healthy instance.

### What would expose an unhealthy module boundary?

If a price change requires edits to inventory SQL scattered across checkout, reporting and returns, the data contract is leaking. Centralize the rule and measure how often independent changes still require coordination.

### When would extraction be justified?

A separately owned capability with a stable interface, distinct scaling needs and tolerable asynchronous consistency can justify its own deployment. Compare those gains with remote failure handling, operations and migration costs. Keep the stock invariant local until its replacement is explicit.

## Revision

Use a shared transaction deliberately, keep module responsibilities visible and scale replicas before assuming a network boundary will help.
