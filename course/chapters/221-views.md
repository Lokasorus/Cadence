{"id": "views", "p": "book", "g": "DBMS", "title": "Views", "level": "Beginner", "tags": ["A stable interface over changing tables", "DBMS"], "prerequisites": "Filtering and grouping", "related": ["ctes", "models"], "sources": {"CREATE VIEW": "https://sqlite.org/lang_createview.html", "SELECT": "https://www.sqlite.org/lang_select.html", "DBMS Tutorial - GeeksforGeeks": "https://www.geeksforgeeks.org/dbms/dbms/"}, "date": "2026-12-31"}

## A stable interface over changing tables

The mobile app and a weekly report both need a list of published lessons. If each client duplicates the filter, changing the publication rule can leave one showing drafts. A view names a stored query so clients can share one definition.

An ordinary view stores its definition. Each query reads the underlying data according to the current transaction's visibility rules. A materialized view stores results that must be refreshed. An ordinary table populated by a one-time SELECT is a snapshot with no automatic relationship to future changes.

Explicit column names make the view a clearer interface. A client can keep asking for lesson and minutes even if a migration later changes how duration is stored. Replacing the view definition can translate the new storage into the old public units.

```dot
"Lesson table" -> "Published view" -> {"App" "Weekly report"}
"Published view" -> "Snapshot at time zero"
```

## Worked example

Start with one published chapter and one draft. Create both a view and a snapshot table from the view. Publish the second chapter. A fresh read through the view sees both. The snapshot still has the original one. A change in the base data is enough to distinguish their behavior.

## Implementation

Run this SQL in a fresh SQLite database. The final query returns the rows shown below, with columns separated by vertical bars.

```sql
-- SQLite
CREATE TABLE lesson(id INTEGER PRIMARY KEY,title TEXT,seconds INTEGER,live INTEGER);
INSERT INTO lesson VALUES(1,'SQL',120,1),(2,'OS',210,0);
CREATE VIEW published(lesson,minutes) AS
 SELECT title,seconds/60.0 FROM lesson WHERE live=1;
CREATE TEMP TABLE snapshot AS SELECT * FROM published;
UPDATE lesson SET live=1 WHERE id=2;
SELECT 'live' AS kind,lesson,minutes FROM published
UNION ALL
SELECT 'snapshot',lesson,minutes FROM snapshot
ORDER BY kind,lesson;
```

```text
live|OS|3.5
live|SQL|2.0
snapshot|SQL|2.0
```

## Reading the result

Dividing by 60.0 preserves fractional minutes. UNION ALL preserves both readings of SQL. A view over a costly join can repeat that work on each read. Inspect the underlying access plan. A snapshot trades storage and staleness for faster reads, and needs an explicit replacement schedule.

## Interview questions

### Can I update a SQLite view directly?

Ordinary SQLite views are read-only. An INSTEAD OF trigger can translate a view operation into controlled base-table changes.

### Does hiding columns guarantee privacy?

A projection alone cannot protect a caller who can open the database file and read base tables. Enforce access at the service or database permission boundary.

### Does a view guarantee display ordering?

Consumers should request the final order in their outer SELECT. A plan or a join can change the order in which rows emerge.

## Revision

Use an ordinary view for a reusable query contract and a snapshot for a deliberate copy. Give copied data a freshness policy.
