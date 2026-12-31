{"id": "sql-basics", "p": "book", "g": "DBMS", "title": "SQL fundamentals", "level": "Beginner", "tags": ["Building a deterministic result", "DBMS"], "prerequisites": "Rows, columns and comparisons", "related": ["aggregates", "joins"], "sources": {"Query Language Understood by SQLite": "https://sqlite.org/lang.html", "SELECT": "https://www.sqlite.org/lang_select.html", "SQL IS NULL - GeeksforGeeks": "https://www.geeksforgeeks.org/sql/sql-is-null-operator/"}, "date": "2026-12-31"}

## Building a deterministic result

A study app needs the two highest-scoring completed attempts for a course. Each word constrains the query. “For a course” restricts rows. “Completed” excludes unknown marks. “Highest” orders them. “Two” sets a limit. “Attempts” means the same learner can appear twice.

Read a simple query in logical order. FROM establishes candidate rows, WHERE retains predicates that evaluate true, SELECT computes displayed values, ORDER BY establishes the order and LIMIT truncates it. The optimizer can rearrange physical work when that does not change semantics. This distinction explains why a result alias is safest in ORDER BY and why a LIMIT without ordering has no stable meaning.

SQL comparisons can yield unknown. A NULL mark does not equal zero. Testing mark = NULL does not find missing scores. Use IS NULL or IS NOT NULL to state the desired treatment.

```dot
"Attempt rows" -> "Course matches and mark known" -> "Select columns" -> "Sort by mark and ID" -> "Take two"
```

## Worked example

Four DB attempts have marks 95, 90, 90 and NULL. An OS attempt has 100. Filtering removes OS and the pending result. Sorting by score alone leaves the second position ambiguous. The lower attempt ID wins the tie. This differs from returning everyone in the two highest score bands.

## Implementation

Run this SQL in a fresh SQLite database. The final query returns the rows shown below, with columns separated by vertical bars.

```sql
-- SQLite
CREATE TABLE attempt(id INTEGER PRIMARY KEY,course TEXT,student TEXT,mark INTEGER);
INSERT INTO attempt VALUES
 (1,'DB','Ada',95),(3,'DB','Bo',90),(2,'DB','Cy',90),
 (4,'DB','Di',NULL),(5,'OS','Eve',100);
SELECT id,student,mark,100-mark AS points_missing
FROM attempt
WHERE course='DB' AND mark IS NOT NULL
ORDER BY mark DESC,id ASC
LIMIT 2;
```

```text
1|Ada|95|5
2|Cy|90|10
```

## Reading the result

The computed column is derived at read time. The deterministic tie rule is part of the product contract. Without an appropriate index the engine may scan every candidate and maintain a small top-k selection or sort the qualifying rows. An index beginning with course and continuing with mark descending and ID ascending can support early termination.

## A second case · NULL and three-valued logic

NULL marks missing information. An ordinary comparison involving it can evaluate to unknown. Negating unknown still gives unknown, so neither score = 50 nor score <> 50 keeps missing scores in a WHERE filter. IS NULL tests missingness explicitly.

Ten attempts include three pending marks. The seven recorded marks sum to 490. AVG(score) gives 70 because only seven values contribute. Replacing pending marks with zeros first gives 49. Those numbers answer different questions about the same class.

When all scores are missing, AVG returns NULL. Choose how to present that state explicitly so an ungraded class cannot masquerade as a class scoring zero.

## Interview questions

### How would you find pending attempts?

Use WHERE mark IS NULL. Do not convert all missing values to zero unless a missing submission is genuinely scored as zero.

### Why bind a course parameter?

Bound values let one statement operate on different courses while preserving the distinction between SQL structure and data. Table or column names require a separate controlled selection.

### Why can a second page repeat an attempt?

Concurrent inserts can shift offsets before the next request. Stable ordering plus a cursor containing both score and ID avoids many offset shifts. A consistent snapshot may still be required.

## Revision

Define row identity, eligibility, projection and total ordering before applying a limit. Give NULL an explicit meaning.
