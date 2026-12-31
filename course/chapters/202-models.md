{"id": "models", "p": "book", "g": "DBMS", "title": "Architecture and data models", "level": "Beginner", "tags": ["Three descriptions of the same data", "DBMS"], "prerequisites": "Tables, rows and keys", "related": ["dbms", "views"], "sources": {"DBMS Tutorial - GeeksforGeeks": "https://www.geeksforgeeks.org/dbms/dbms/", "PostgreSQL: Documentation: 19: Part I. Tutorial": "https://www.postgresql.org/docs/current/tutorial.html", "Query Planning": "https://www.sqlite.org/queryplanner.html"}, "date": "2026-12-31"}

## Three descriptions of the same data

A student sees a progress bar. A course author sees one row per chapter. A storage engineer sees pages, indexes and write patterns. These views can coexist because a database separates what each consumer sees from the logical relationships and the physical representation.

An external schema describes the interface for one group of clients. A conceptual schema defines entities, relationships and constraints across the whole application. The internal schema concerns storage layout and access paths. Physical independence means adding an index should not require changing the report. Logical independence means a compatible view can shield readers from some changes to the underlying tables.

A data model answers a different question. Relational rows suit independent entities joined in many combinations. A document can keep a bounded aggregate together. A graph represents edges directly when paths are central. A client-server deployment can implement any of these models.

```dot
{"Learner summary" "Editor detail"} -> "Logical chapter records"
"Logical chapter records" -> {"Table pages" "Secondary index"}
```

## Worked example

Expose progress as one row per learner. Internally store three chapter rows for Ada and two for Bo. Ada has two complete entries and Bo one. Add a covering index and check that the externally visible counts remain the same. The query specifies an order because an index change can otherwise change presentation.

## Implementation

Run this SQL in a fresh SQLite database. The final query returns the rows shown below, with columns separated by vertical bars.

```sql
-- SQLite
CREATE TABLE progress(
 learner TEXT NOT NULL, chapter INTEGER NOT NULL,
 done INTEGER NOT NULL CHECK(done IN (0,1)),
 PRIMARY KEY(learner,chapter)
);
INSERT INTO progress VALUES
 ('Ada',1,1),('Ada',2,0),('Ada',3,1),('Bo',1,0),('Bo',3,1);
CREATE VIEW summary AS
 SELECT learner,SUM(done) AS finished,COUNT(*) AS total
 FROM progress GROUP BY learner;
CREATE TEMP TABLE before_index AS SELECT * FROM summary;
CREATE INDEX report_index ON progress(learner,done);
SELECT s.learner,s.finished,s.total,
       s.finished=b.finished AND s.total=b.total AS unchanged
FROM summary s JOIN before_index b USING(learner)
ORDER BY s.learner;
```

```text
Ada|2|3|1
Bo|1|2|1
```

## Reading the result

The stored comparison table freezes the first result. The view recomputes over current data. A final 1 means both totals agree. The index contains the grouping and measure columns, so the optimizer may choose to scan it alone. Reading every contribution remains linear in the number of entries. Maintaining the extra index consumes storage and write work.

## Interview questions

### Is a three-tier application the same as three-schema architecture?

Presentation, service and persistence tiers separate runtime responsibilities. The three schemas describe levels of data abstraction within a database design.

### Why avoid SELECT * in a public view?

Consumers may depend on column order and meaning. Explicit names communicate the contract and make migrations easier to review.

### Can a view hide any schema change?

It can often reconstruct a renamed or split attribute. If an old fact is discarded or its meaning changes, no view can reliably reconstruct the missing information.

## Revision

Name the client contract, logical relationships and physical access paths separately. Test output compatibility independently of query performance.
