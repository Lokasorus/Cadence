{"id": "hld-data-choice", "p": "system", "g": "Databases", "title": "SQL versus NoSQL", "level": "Intermediate", "tags": ["Choose storage from the operations that must stay correct", "Databases"], "prerequisites": "Data models, joins and transaction boundaries", "related": ["nosql", "hld-design", "hld-capacity"], "sources": {"Understand Data Models - Azure Architecture Center | Microsoft Learn": "https://learn.microsoft.com/en-us/azure/architecture/guide/technology-choices/data-store-overview", "PostgreSQL: Documentation: 19: 5.5. Constraints": "https://www.postgresql.org/docs/current/ddl-constraints.html", "Embedded Data in Your MongoDB Schema - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/data-modeling/embedding/", "JSON Functions And Operators": "https://www.sqlite.org/json1.html"}, "date": "2026-12-31"}

## Choose storage from the operations that must stay correct

A marketplace has two difficult requests. The buyer needs an order page containing all purchased items exactly as they appeared at checkout. The warehouse needs to find every order containing a recalled product. One query starts with an order ID and wants all its lines. The other starts with a product and crosses many orders. Choosing storage by the number of users alone misses this asymmetry.

SQL is a query language commonly associated with relational systems. NoSQL groups several different models, including documents, key-value stores, wide columns and graphs. They differ in indexing, transaction scope, consistency and operational behavior. A relational database may store JSON. A document database may support transactions. Compare specific access paths and guarantees instead of assigning each property to an entire category.

## Write down the necessary invariants

`POST /orders` records an authenticated buyer, unique request identity and immutable line snapshots. The sum of quantity times accepted unit price must equal the receipt. `GET /orders/{id}` returns only the buyer's order. A restricted `GET /recalls/{sku}` identifies affected orders without exposing customer details to an ordinary shopper.

In a relational design store `orders(id,buyer)` and `line(order_id,position,sku,qty,price)`. An index beginning with SKU serves recall lookups. A document representation embeds the lines in an order. One lookup can return the entire bounded aggregate. A cross-order lookup needs an appropriate nested-field index or a separately maintained projection.

```dot
"Buyer" -> "Order document"
"Order document" -> {"Line A" "Line B"}
"Recall lookup" -> "Inspect all documents"
```

If recall must be complete immediately after checkout, maintain the relevant index inside the authoritative write boundary. A downstream reporting projection can lag. If a delay is acceptable, publish committed changes and measure its freshness. Avoid writing two independent systems synchronously without a recovery plan.

```dot
"Checkout" -> "Authoritative orders"
"Authoritative orders" -> "Order lines"
"Order lines" -> "SKU index"
"Buyer read" -> "Order lines"
"Recall read" -> "SKU index"
```

## Worked example

Assume 100,000 orders a day with four lines on average. A 300-byte header and four 150-byte lines total 900 bytes. One year adds 32.85 GB before indexes and replication. At 600 order reads/s, that is 540 KB/s of raw payload before encoding. One large order can violate a document-size assumption even when the average looks small.

The program uses SQLite to hold the same facts in normalized rows and embedded JSON. It compares result sets for one recalled SKU. This isolates the shape of the query and does not measure another database engine's performance. Use a Python build linked to SQLite with JSON functions.

## Implementation

Save as `hld-data-choice.py` and run `python hld-data-choice.py` with Python 3.11 or newer.

```python
import json
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE doc(id INTEGER PRIMARY KEY, body TEXT NOT NULL);
CREATE TABLE line(order_id INTEGER,pos INTEGER,sku TEXT,qty INTEGER,
                  PRIMARY KEY(order_id,pos));
CREATE INDEX recall ON line(sku,order_id);
""")
orders = {1:[("A",2),("B",1)], 2:[("B",1)], 3:[("A",1),("A",2)]}
with db:
    for key, items in orders.items():
        body = [{"sku":sku, "qty":qty} for sku,qty in items]
        db.execute("INSERT INTO doc VALUES(?,?)", (key,json.dumps(body)))
        db.executemany("INSERT INTO line VALUES(?,?,?,?)",
                       [(key,pos,sku,qty) for pos,(sku,qty) in enumerate(items)])

def recall(sku):
    rows = db.execute("""SELECT DISTINCT order_id FROM line
                         WHERE sku=? ORDER BY order_id""", (sku,)).fetchall()
    docs = db.execute("""SELECT id FROM doc AS d WHERE EXISTS (
        SELECT 1 FROM json_each(d.body) AS j
        WHERE json_extract(j.value,'$.sku')=?) ORDER BY id""", (sku,)).fetchall()
    assert rows == docs
    return [row[0] for row in rows]

for sku in ("A","B","X"):
    print(sku, recall(sku))
```

```text
A [1, 3]
B [1, 2]
X []
```

## Reading the result

Order three contains A twice and appears once. DISTINCT handles duplicate rows in the indexed representation. EXISTS expresses membership inside a document. For L indexed lines and k matches a B-tree seek and range scan costs approximately O(log L + k) before any extra deduplication. The unindexed JSON path can inspect all lines. An engine with a suitable nested index could avoid that scan.

Keep authoritative order history separate from the changing product catalog. If a recall projection fails, rebuild it from committed snapshots and verify coverage through a known source version. Monitor large aggregates, index maintenance time and projection lag. Test the most selective and least selective products.

## Interview questions

### Does a flexible document remove the need for a schema?

Readers still depend on fields, units and types. Version and validate the stored representation even when the database accepts multiple shapes.

### Why keep a historical price when the catalog already has a price?

The receipt records what was accepted at purchase. Updating the catalog should not retroactively change past orders. Deliberate historical duplication has a clear owner and lifetime.

### How would you pick the first production design?

Rank invariants and queries by consequence and frequency. Prototype the required indexes and transactions, measure realistic data distributions and rehearse recovery. Introduce another store only for a measurable requirement that justifies its synchronization cost.

## Revision

Compare concrete operations, aggregate size, index support and recovery obligations. Query shape and correctness determine which trade-offs matter.
