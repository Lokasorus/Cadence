{"id": "joins", "p": "book", "g": "DBMS", "title": "Joins", "level": "Intermediate", "tags": ["Which rows survive when a match is missing?", "DBMS"], "prerequisites": "SQL filtering and candidate keys", "related": ["relational", "aggregates"], "sources": {"SQL Joins (Inner, Left, Right and Full Join) - GeeksforGeeks": "https://www.geeksforgeeks.org/sql/sql-join-set-1-inner-left-right-and-full-joins/", "SELECT": "https://www.sqlite.org/lang_select.html"}, "date": "2026-12-31"}

## Which rows survive when a match is missing?

A teacher wants every enrolled learner and the number of passing submissions. An inner join keeps matching pairs. A left join also retains a learner with no matches, supplying NULL values for the submission columns. A cross join forms every possible pairing. A full outer join preserves unmatched rows from both inputs.

There are two questions in an outer join. The ON predicate decides what constitutes a match. WHERE decides which joined rows survive. Placing the passing condition in WHERE after a left join can eliminate students with no passing rows. A common attempted fix adds “or submission ID is null”. It still misses a learner who has submissions but fails them all.

Join cardinality follows matches, not the number of parents. Two students with three passes each create six matching pairs. Joining those pairs to a second one-to-many relation can multiply them again.

```dot
"Roster" -> "Preserve every learner"
"Attempts" -> "Match ID and passing score"
{"Preserve every learner" "Match ID and passing score"} -> "Left join" -> "Count matched IDs"
```

## Worked example

Ada has two passes and one failure. Bo has only a failure. Cy has never submitted. Filtering inside ON gives Ada two matches and each remaining learner one null-extended row. Counting the right-hand ID displays zero for Bo and Cy while counting all rows would show one.

## Implementation

Run this SQL in a fresh SQLite database. The final query returns the rows shown below, with columns separated by vertical bars.

```sql
-- SQLite
CREATE TABLE learner(id INTEGER PRIMARY KEY,name TEXT NOT NULL);
CREATE TABLE attempt(id INTEGER PRIMARY KEY,owner INTEGER,mark INTEGER);
INSERT INTO learner VALUES(1,'Ada'),(2,'Bo'),(3,'Cy');
INSERT INTO attempt VALUES(1,1,82),(2,1,63),(3,1,40),(4,2,20);
SELECT l.name,COUNT(a.id) AS passes,COUNT(*) AS joined_rows
FROM learner l LEFT JOIN attempt a ON a.owner=l.id AND a.mark>=60
GROUP BY l.id,l.name ORDER BY l.id;
```

```text
Ada|2|2
Bo|0|1
Cy|0|1
```

## Reading the result

Grouping uses the ID as well as the name, preserving different people named Ada. For an indexed nested-loop join, a composite index on owner and mark can find matching attempts per learner. The work still includes every returned match. An output with millions of genuine pairs cannot be made small by adding an index.

## A second case · Inner, outer and cross joins

An inner join emits one row per matching pair, so a single parent can appear several times. A left outer join additionally emits a row for each unmatched parent with missing right-side fields. A cross join pairs every left row with every right row.

Six students include three with four submissions each. The submission table has 12 rows. An inner join by student produces 12 results, a left join gives 15 and a cross join gives 72. Counting distinct students answers a different question.

To retain students without accepted submissions, put the acceptance test in the join condition. A WHERE test on the right side would discard their placeholder rows.

## Interview questions

### What if the requirement is only whether a learner passed?

Use EXISTS with a matching attempt. It expresses a yes-or-no condition and avoids multiplying the parent row.

### How do you find students who never passed?

Use NOT EXISTS with the pass predicate, or use the same left join and retain rows where the non-null right-side ID is missing.

### Why can a tuition total double after adding assessments?

Tuition stored once per student is repeated per matching attempt. Aggregate each child relation at the target grain first, then join the summaries.

## Revision

Declare the preserved side and match conditions. Count a guaranteed non-null key on the optional side. Test a parent with no children and one with only rejected children.
