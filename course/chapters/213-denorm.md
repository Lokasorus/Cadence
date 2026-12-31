{"id": "denorm", "p": "book", "g": "DBMS", "title": "Denormalization", "level": "Intermediate", "tags": ["Buying a faster read with extra maintenance", "DBMS"], "prerequisites": "Grouping and normalized tables", "related": ["normalization", "triggers"], "sources": {"GeeksforGeeks · Normalization": "https://www.geeksforgeeks.org/dbms/introduction-of-database-normalization/", "SQL HAVING Clause - GeeksforGeeks": "https://www.geeksforgeeks.org/sql/sql-having-clause-with-examples/", "SELECT": "https://www.sqlite.org/lang_select.html"}, "date": "2026-12-31"}

## Buying a faster read with extra maintenance

A dashboard displays the number of finished chapters for every course. Counting events on every refresh is correct but can dominate a busy service. Storing a finished count per course creates a derived fact. Denormalization is intentional redundancy chosen for a measured access pattern.

Define the source of truth first. Here the set of completion rows is authoritative and the summary is disposable. Updates can occur in the same transaction for immediate consistency or through an asynchronous process with bounded staleness. In either design a repair query must be able to derive the answer from base records.

A count is especially vulnerable to duplicated delivery. Replaying “increment by one” twice changes the answer twice. Rebuilding from a set with a unique completion identity produces a stable result.

```dot
"Completion records" -> "Aggregate per course" -> "Summary table" -> "Dashboard"
"Completion records" -> "Reconciliation" -> "Repair summary"
```

## Worked example

OS has two completions and DB has zero. The stored summary says OS has three and DB has one. Group over all courses with a left join. Counting only matching completion IDs allows DB to return to zero. Running the same rebuild twice must give identical totals.

## Implementation

Run this SQL in a fresh SQLite database. The final query returns the rows shown below, with columns separated by vertical bars.

```sql
-- SQLite
CREATE TABLE course(id TEXT PRIMARY KEY NOT NULL);
CREATE TABLE completion(course TEXT,lesson INTEGER,PRIMARY KEY(course,lesson));
CREATE TABLE summary(course TEXT PRIMARY KEY NOT NULL,total INTEGER NOT NULL);
INSERT INTO course VALUES('OS'),('DB');
INSERT INTO completion VALUES('OS',1),('OS',2);
INSERT INTO summary VALUES('OS',3),('DB',1);
BEGIN;
DELETE FROM summary;
INSERT INTO summary
 SELECT c.id,COUNT(x.lesson) FROM course c
 LEFT JOIN completion x ON c.id=x.course GROUP BY c.id;
COMMIT;
SELECT course,total FROM summary ORDER BY course;
```

```text
DB|0
OS|2
```

## Reading the result

The transaction prevents readers using ordinary isolation from seeing the intermediate empty summary. A full rebuild scans contributing data and writes one row per course. A keyed lookup on the summary then avoids repeatedly visiting all completions. At scale the rebuild can hold locks or generate substantial log traffic. Incremental maintenance plus periodic reconciliation is a common compromise.

## Interview questions

### Why not count every joined row?

The outer join preserves a row for an empty course. COUNT(*) would turn that placeholder into a fictitious completion. Count a non-null child identity instead.

### How can summaries become a write bottleneck?

Many independent events updating one popular course contend on one summary row. Batching or sharding counters reduces contention at the cost of more complex reads.

### What should a stale dashboard disclose?

Show its refresh time or event watermark and document the acceptable delay. Avoid using a delayed count to authorize an irreversible decision.

## Revision

Keep the authoritative facts recoverable. Define freshness, replay behavior, deletion handling and a reconciliation path before storing derived values.
