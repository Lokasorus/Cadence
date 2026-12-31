{"id": "indexes", "p": "book", "g": "DBMS", "title": "Indexes", "level": "Intermediate", "tags": ["What a composite key can skip", "DBMS"], "prerequisites": "Ordered keys and SQL predicates", "related": ["query-plan", "keys"], "sources": {"Introduction of B+ Tree - GeeksforGeeks": "https://www.geeksforgeeks.org/dbms/introduction-of-b-tree/", "Query Planning": "https://www.sqlite.org/queryplanner.html", "EXPLAIN QUERY PLAN": "https://www.sqlite.org/eqp.html"}, "date": "2026-12-31"}

## What a composite key can skip

The dashboard asks for one learner's newest completed lessons. Scanning a million rows to return three works functionally but ignores the ordering in the request. A B-tree index maintains a searchable order as rows change. Internal decisions narrow the range and ordered entries allow a run of neighbors to be visited together.

In a lexicographic index on learner, done, day descending and ID descending, the rows for one learner form a region. Within that region the two status values form narrower ranges. Once the query fixes both leading keys, the remaining order matches the desired output. If done is unconstrained, results from different status regions must be combined to obtain one day order.

Each index costs space and maintenance on relevant writes. Adding every displayed column can avoid base-table lookups for a query but makes the index larger and can reduce the number of entries that fit on one page.

```dot
"All index entries" -> {"Ada" "Bo"}
"Ada" -> {"Pending" "Completed"}
"Completed" -> "Day descending" -> "ID descending within ties"
```

## Worked example

Ada completed two lessons on day 9 and one on day 7. A pending lesson on day 10 is irrelevant. Bo's newer lesson also falls outside the chosen prefix. Seeking to the Ada-completed range and reading its first two entries returns IDs 4 and 2.

## Implementation

Run this SQL in a fresh SQLite database. The final query returns the rows shown below, with columns separated by vertical bars.

```sql
-- SQLite
CREATE TABLE activity(id INTEGER PRIMARY KEY,learner TEXT,done INTEGER,day INTEGER);
INSERT INTO activity VALUES
 (1,'Ada',1,7),(2,'Ada',1,9),(3,'Ada',0,10),(4,'Ada',1,9),(5,'Bo',1,12);
CREATE INDEX latest ON activity(learner,done,day DESC,id DESC);
SELECT id,day FROM activity
WHERE learner='Ada' AND done=1
ORDER BY day DESC,id DESC LIMIT 2;
```

```text
4|9
2|9
```

## Reading the result

The tie-breaker is part of the order contract. A suitable tree access path needs a descent and k consecutive entries, often described as O(log n + k) for a covered range. Small fixtures can still make a scan attractive. Inspect EXPLAIN QUERY PLAN on representative data and measure writes as well as reads.

## A second case · B+ trees and clustered indexes

A B+ tree packs many separator keys into each internal page, keeping the descent short. Data entries live at the leaves. Once the first matching leaf is found, a range query can follow neighboring leaves. Whether retrieving the actual rows costs more depends on their physical layout.

A range of 120 records needs three leaves at 50 records per leaf if it starts on a boundary. Add two internal pages for five reads. If every entry points to a distinct uncached data page, fetching the rows raises the count to 125.

Cached pages, partially filled leaves and covering indexes can all change the observed I/O. Compare page reads with returned row counts.

## Interview questions

### Will this index be ideal for day alone?

The leading columns partition the date order. The engine might consider a scan or skip-scan, but one contiguous day range is unavailable across all prefixes.

### How does a hash index differ?

Equality lookup is its natural operation. A hash table does not inherently arrange neighboring days in order for range iteration.

### Why might a low-cardinality status index help?

A rare state such as a tiny pending queue can still be selective. Consider a partial index for the frequently queried minority and check the actual distribution.

## Revision

Write out the index tuples in order. Fix equality prefixes, find the first range and ask which remaining order and columns the scan supplies.
