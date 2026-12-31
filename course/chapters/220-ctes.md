{"id": "ctes", "p": "book", "g": "DBMS", "title": "CTEs", "level": "Intermediate", "tags": ["Naming intermediate results and traversing a hierarchy", "DBMS"], "prerequisites": "Subqueries and joins", "related": ["subquery", "views"], "sources": {"The WITH Clause": "https://www.sqlite.org/lang_with.html", "Common Table Expression (CTE) in SQL - GeeksforGeeks": "https://www.geeksforgeeks.org/sql/cte-in-sql/"}, "date": "2026-12-31"}

## Naming intermediate results and traversing a hierarchy

A course has modules, modules have units and units can contain lessons. A fixed chain of joins works only up to a predetermined depth. A recursive common table expression can describe the same parent-to-child step once and apply it until no new rows remain.

A regular CTE names a query result within one statement. It can separate filtering, aggregation and presentation without creating a permanent database object. A recursive CTE adds a starting set and a recursive term that consumes previously reached rows. Under UNION ALL every generated row is eligible for further expansion. A cycle can therefore keep generating work unless the query or schema prevents it.

Consider what constitutes a duplicate. UNION can suppress identical rows, but a row containing a changing depth or path can still be different on every lap.

```dot
"Course 1" -> {"Unit 2" "Unit 3"}
"Unit 2" -> "Lesson 4"
"Lesson 4" -> "Lesson 5"
```

## Worked example

Start with node 1 at depth zero. Its children 2 and 3 appear at depth one. Only node 2 has a child, producing 4 at depth two. Node 5 appears at depth three. A slash-delimited path distinguishes ID 2 from ID 12 when checking whether a node has been visited.

## Implementation

Run this SQL in a fresh SQLite database. The final query returns the rows shown below, with columns separated by vertical bars.

```sql
-- SQLite
CREATE TABLE item(id INTEGER PRIMARY KEY,parent INTEGER,name TEXT);
INSERT INTO item VALUES(1,NULL,'Course'),(2,1,'Data'),(3,1,'OS'),
 (4,2,'SQL'),(5,4,'Joins');
CREATE INDEX children ON item(parent);
WITH RECURSIVE tree(id,name,depth,path) AS (
 SELECT id,name,0,'/'||id||'/' FROM item WHERE id=1
 UNION ALL
 SELECT c.id,c.name,t.depth+1,t.path||c.id||'/'
 FROM tree t JOIN item c ON c.parent=t.id
 WHERE instr(t.path,'/'||c.id||'/')=0
)
SELECT name,depth,path FROM tree ORDER BY depth,id;
```

```text
Course|0|/1/
Data|1|/1/2/
OS|1|/1/3/
SQL|2|/1/2/4/
Joins|3|/1/2/4/5/
```

## Reading the result

The anchor initializes all four columns. The recursive term increments the depth and extends the ancestor path. Final ORDER BY specifies display order independently of traversal mechanics. Finding children by parent benefits from the index. Copying and scanning an increasingly long path can still cost quadratic total characters on a deep chain.

## A second case · CTEs, subqueries and EXISTS

A common table expression gives a name to an intermediate query. A correlated subquery can refer to its surrounding row. EXISTS evaluates whether the inner query yields at least one match, so ten matching records need only make the outer condition true once.

To list students who submitted this week, define the week’s submissions in a CTE, then test for a matching student ID. If a linear probe finds the first match at seven out of 24, it can skip 17 candidates.

The optimizer may transform this into a semi-join. A named CTE does not universally force materialization, so inspect the engine’s plan before predicting work.

## Interview questions

### Is a CTE always materialized?

No. The engine may inline or materialize an ordinary CTE depending on its rules, hints and query shape. Inspect the plan before relying on performance.

### Could one node appear more than once?

In a graph with several paths, the path check prevents cycles only on the current branch. Distinct paths can still reach the same node. Decide whether to return paths or unique nodes.

### Why keep the anchor restrictive?

It determines which components are explored. Starting at every node can enumerate all ancestor-descendant paths and greatly increase work.

## Revision

Write the anchor, the expansion rule and a termination argument. Add explicit ordering when callers depend on traversal order.
