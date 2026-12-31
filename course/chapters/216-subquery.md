{"id": "subquery", "p": "book", "g": "DBMS", "title": "Subqueries", "level": "Intermediate", "tags": ["When the answer depends on another answer", "DBMS"], "prerequisites": "SELECT and aggregate functions", "related": ["correlated", "ctes"], "sources": {"SELECT": "https://www.sqlite.org/lang_select.html", "Common Table Expression (CTE) in SQL - GeeksforGeeks": "https://www.geeksforgeeks.org/sql/cte-in-sql/", "Query Language Understood by SQLite": "https://sqlite.org/lang.html"}, "date": "2026-12-31"}

## When the answer depends on another answer

“List attempts above the class average” needs a single threshold computed from the same data. A scalar subquery can supply that value inside a comparison. A membership subquery produces candidate values for IN. A derived table in FROM supplies rows and columns to another query. Choose the form that matches the shape of the needed result.

A noncorrelated inner query has no references to the surrounding row. Its result can be reasoned about independently. The optimizer may evaluate it once or transform it into another equivalent operation. Thinking in terms of data dependence is more portable than assuming a particular execution sequence.

For a scalar result prefer an aggregate or a unique lookup. SQL engines differ when a scalar subquery produces several rows. SQLite can take the first row, which is unsafe if the intended choice has no explicit order. Other engines can reject the statement.

```dot
"All marks" -> "Average of known values" -> "Threshold"
"Attempt rows" -> "Compare each mark"
"Threshold" -> "Compare each mark" -> "Above-average results"
```

## Worked example

The known marks 50, 70 and 90 average 70. A missing mark contributes neither to the sum nor to the divisor. Strictly above means only 90 qualifies. If the threshold used every course, a high score in OS could distort the intended DB comparison.

## Implementation

Run this SQL in a fresh SQLite database. The final query returns the rows shown below, with columns separated by vertical bars.

```sql
-- SQLite
CREATE TABLE attempt(id INTEGER PRIMARY KEY,course TEXT,mark INTEGER);
INSERT INTO attempt VALUES(1,'DB',50),(2,'DB',70),(3,'DB',90),
 (4,'DB',NULL),(5,'OS',100);
SELECT id,mark FROM attempt
WHERE course='DB' AND mark > (
 SELECT AVG(mark) FROM attempt WHERE course='DB'
)
ORDER BY id;
```

```text
3|90
```

## Reading the result

The inner filter determines the comparison population. The outer filter selects candidates. Removing the outer filter would admit the OS score as well. With no suitable index a strategy that calculates the average once and then scans candidates uses two linear passes. A qualifying index may narrow both operations.

## Interview questions

### What if every mark is NULL?

AVG produces NULL. Comparisons with that threshold yield unknown and the WHERE clause retains no rows. Define a fallback only if the application has a meaningful rule.

### Why can NOT IN fail with missing values?

A list containing NULL can make a nonmatching comparison unknown. NOT EXISTS with an explicit equality condition better expresses the absence of a matching record.

### When should you use a derived table?

If you need several statistics such as average and count together, expose one grouped row per course and join on course. This also makes the comparison population visible.

## Revision

Determine the inner query's shape and scope before choosing scalar comparison, membership or a derived relation. Test empty inputs and unknown values.
