{"id": "correlated", "p": "book", "g": "DBMS", "title": "Correlated subqueries", "level": "Intermediate", "tags": ["Using the current outer row as a parameter", "DBMS"], "prerequisites": "Subqueries and SQL aliases", "related": ["subquery", "indexes"], "sources": {"SELECT": "https://www.sqlite.org/lang_select.html", "Common Table Expression (CTE) in SQL - GeeksforGeeks": "https://www.geeksforgeeks.org/sql/cte-in-sql/", "Query Planning": "https://www.sqlite.org/queryplanner.html"}, "date": "2026-12-31"}

## Using the current outer row as a parameter

A dashboard wants the latest attempt for every learner. Computing one maximum timestamp for the whole class would return only the latest activity anywhere. A correlated subquery refers to the outer learner so each comparison stays within its group.

One useful formulation defines a winner by absence. A row wins if no row from the same person is newer. This is an anti-join expressed with NOT EXISTS. Timestamps can tie, so make the order total with a second unique key. A higher ID breaks equal timestamps here.

Think of testing a candidate against potential challengers. This logical description does not require a database engine to run a fresh table scan for every candidate. It may use an index or transform the query.

```dot
"Outer candidate A" -> "Same learner?"
"Same learner?" -> "Later timestamp or larger tied ID?"
"Later timestamp or larger tied ID?" -> {"Challenger exists · discard" "No challenger · retain"}
```

## Worked example

Ada has attempts 1 and 3 at time 10 and attempt 2 at time 9. Attempt 1 loses on ID to 3. Attempt 2 loses on time even though its ID exceeds 1. Bo has one earlier attempt and still appears because challengers must belong to Bo.

## Implementation

Run this SQL in a fresh SQLite database. The final query returns the rows shown below, with columns separated by vertical bars.

```sql
-- SQLite
CREATE TABLE attempt(id INTEGER PRIMARY KEY,learner TEXT NOT NULL,t INTEGER NOT NULL);
INSERT INTO attempt VALUES(1,'Ada',10),(2,'Ada',9),(3,'Ada',10),(4,'Bo',4);
CREATE INDEX history ON attempt(learner,t,id);
SELECT a.learner,a.id,a.t
FROM attempt a
WHERE NOT EXISTS (
 SELECT 1 FROM attempt b
 WHERE b.learner=a.learner
 AND (b.t>a.t OR (b.t=a.t AND b.id>a.id))
)
ORDER BY a.learner;
```

```text
Ada|3|10
Bo|4|4
```

## Reading the result

The inner query refers to a.learner, a.t and a.id. Omitting the first condition makes the winner global. Without a good access path a nested scan can do O(n²) comparisons. The index groups histories by learner and can narrow the challenger search. Inspect the plan rather than assuming the OR condition becomes a single efficient range.

## Interview questions

### Why does SELECT 1 suffice?

EXISTS asks whether a qualifying row is present. Its projected values are irrelevant to that existence test.

### How can you retain all latest ties?

Remove the ID comparison and test only for a strictly greater time. Multiple winners then satisfy the stated contract.

### When might a window function be clearer?

Ranking every row within a partition gives a direct expression of the ordering and easily extends to the latest three. Compare plans for broad scans and selective lookups.

## Revision

Identify the correlation key, the ordering rule and the tie decision. Read NOT EXISTS as a claim that no counterexample exists.
