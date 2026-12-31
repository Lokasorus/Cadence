{"id": "hld-db-index", "p": "system", "g": "Databases", "title": "Indexes", "level": "Intermediate", "tags": ["Make the newest twenty orders an indexed read", "Databases"], "prerequisites": "Composite keys, query plans and pagination", "related": ["indexes", "query-plan", "hld-rest"], "sources": {"SQLite · Query planning": "https://www.sqlite.org/queryplanner.html", "PostgreSQL: Documentation: 19: 65.1. B-Tree Indexes": "https://www.postgresql.org/docs/current/btree.html"}, "date": "2026-12-31"}

## Make the newest twenty orders an indexed read

A merchant opens the newest paid orders for one store. A single index on status finds paid orders everywhere. A single index on time starts with the newest orders everywhere. Either can still examine thousands of unrelated entries before finding twenty qualifying rows. A useful index encodes the ordering of the query the service actually runs.

The route `GET /stores/{id}/orders?status=paid` checks merchant access and orders results by creation time descending, then order ID descending. Store `orders(id,store,status,created,total)`. The write path inserts an open order and changes its status only after confirmation. Every change to an indexed status also changes the index. A lower read cost has a write and storage price.

```dot
"Status index" -> "All paid orders"
"All paid orders" -> "Filter one store"
"Filter one store" -> "Sort and keep 20"
```

## Align equality, range and projection

Place store and status first so their equal values select a contiguous index range. Follow with creation time and ID in the requested order. The ID makes ties deterministic and permits an exclusive cursor on both values. Include total at the end if avoiding a table lookup for every summary is valuable. This is a covering index for the selected fields under SQLite's index representation.

Reversing the first two equality columns can also satisfy this specific query. Choose their order by related queries. For example, leading with store helps locate all records for a store, although an unconstrained status between store and time no longer provides a single global time order for that store. Review the whole workload before adding redundant indexes.

```dot
"Store and status" -> "Seek to matching range"
"Seek to matching range" -> "Newest time then ID"
"Newest time then ID" -> "Read total from index"
"Read total from index" -> "Stop at page limit"
```

## Worked example

Assume ten million rows and an estimated 48 bytes per index entry. Raw index entries require 480 MB before free space and internal pages. At 800 inserts/s the logical index payload added is 38.4 KB/s. Physical writes also include logging and page maintenance. At 600 page reads/s, twenty 100-byte summaries produce 1.2 MB/s of response data.

Build two thousand rows and run the same deterministic query before and after introducing the index. Force a table scan only for the baseline comparison. Check result equality and inspect whether the planner selects the new index without forcing it.

## Implementation

Save as `hld-db-index.py` and run `python hld-db-index.py` with Python 3.11 or newer.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE orders(id INTEGER PRIMARY KEY,store INTEGER,status TEXT,created INTEGER,total INTEGER)")
db.executemany("INSERT INTO orders VALUES(?,?,?,?,?)",
               [(i,i%7,"paid" if i%3 else "open",i//10,100+i) for i in range(2000)])

def statement(source):
    return (f"SELECT id,created,total FROM {source} "
            "WHERE store=? AND status=? ORDER BY created DESC,id DESC LIMIT 20")

args = (2,"paid")
baseline = db.execute(statement("orders NOT INDEXED"), args).fetchall()
db.execute("CREATE INDEX recent ON orders(store,status,created DESC,id DESC,total)")
query = statement("orders")
rows = db.execute(query, args).fetchall()
plan = db.execute("EXPLAIN QUERY PLAN " + query, args).fetchall()
assert rows == baseline and len(rows) == 20
assert all((a[1],a[0]) > (b[1],b[0]) for a,b in zip(rows,rows[1:]))
print("top", rows[:3])
print("planner chose recent", any("recent" in step[3] for step in plan))
```

```text
top [(1997, 199, 2097), (1990, 199, 2090), (1976, 197, 2076)]
planner chose recent True
```

## Reading the result

The top rows include tied times. The later ID appears first. Query-plan wording can change between SQLite releases, so the program checks only for the chosen index name. The source names in the helper are fixed local constants. Bind all user values as query parameters and restrict sort options to reviewed expressions.

An ordered index can reduce work to a logarithmic seek plus scanning the page. A scan must examine the table and maintain ordering for matching rows. Cold reads still depend on page locality. Compare query latency, rows inspected, write latency and storage growth under realistic status transitions. Build large indexes through a supported online procedure when possible. Monitor lock waits and prepare a rollback path before removing an existing access path.

## Interview questions

### Why add ID if created is indexed?

Equal timestamps leave the relative order unspecified. A unique final sort column prevents unstable page boundaries and lets a cursor locate the exact next entry.

### Would you include the complete invoice in this index?

Large fields increase page count and reduce fan-out. Cover compact fields on a frequent listing and fetch invoice content separately when the user opens a detail page.

### What if only a tiny fraction of orders is paid?

A filtered index on that subset can reduce space and maintenance for other rows. Verify that the engine can prove the query predicate implies the index condition, especially for parameterized queries.

## Revision

Start with the actual filter and order. Check a real plan, verify unchanged results and measure the extra cost on writes.
