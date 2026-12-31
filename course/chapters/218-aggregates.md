{"id": "aggregates", "p": "book", "g": "DBMS", "title": "Aggregates", "level": "Beginner", "tags": ["Where a row filter becomes a group filter", "DBMS"], "prerequisites": "Filtering and grouping", "related": ["rank", "joins"], "sources": {"SQL HAVING Clause - GeeksforGeeks": "https://www.geeksforgeeks.org/sql/sql-having-clause-with-examples/", "SQL IS NULL - GeeksforGeeks": "https://www.geeksforgeeks.org/sql/sql-is-null-operator/", "SELECT": "https://www.sqlite.org/lang_select.html"}, "date": "2026-12-31"}

## Where a row filter becomes a group filter

A coordinator wants courses with at least two graded attempts and an average of at least 75. The input contains practice attempts that should never contribute. WHERE removes those rows before grouping. GROUP BY establishes one output candidate per course. HAVING tests facts that exist only after the group has been formed.

COUNT(*) counts rows, COUNT(mark) counts known marks and AVG(mark) divides by the number of known marks. SUM over no known values is generally NULL. A zero and an unknown encode different observations. Decide whether an ungraded attempt counts toward participation, performance or both.

A second trap is averaging averages. A course with 100 marks and one with two should have equal influence only if the target is the average course. To get the average attempt, combine sums and counts.

```dot
"Raw submissions" -> "WHERE assessed" -> "GROUP BY course" -> "Compute counts and average" -> "HAVING enough evidence"
```

## Worked example

DB contributes 80, 70 and a pending submission. A practice score of 10 is ignored. DB has three assessed submissions and two graded ones. Its average is 75. OS has a single 99 and fails the evidence threshold. AI has two graded attempts averaging 65 and fails the score threshold.

## Implementation

Run this SQL in a fresh SQLite database. The final query returns the rows shown below, with columns separated by vertical bars.

```sql
-- SQLite
CREATE TABLE score(course TEXT,kind TEXT,mark INTEGER);
INSERT INTO score VALUES
 ('DB','exam',80),('DB','exam',70),('DB','exam',NULL),('DB','practice',10),
 ('OS','exam',99),('AI','exam',60),('AI','exam',70);
SELECT course,COUNT(*),COUNT(mark),ROUND(AVG(mark),1)
FROM score WHERE kind='exam'
GROUP BY course
HAVING COUNT(mark)>=2 AND AVG(mark)>=75
ORDER BY course;
```

```text
DB|3|2|75.0
```

## Reading the result

Both HAVING conditions apply to the same group. Rounding only the displayed average avoids promoting a group whose true score falls below the threshold. Streaming grouped input can use a running accumulator. Unordered input may require a temporary structure or sort. Counting distinct students can take much more state than counting submissions.

## A second case · Grouping, HAVING and aggregates

A grouped query produces one summary per distinct grouping key. WHERE determines which individual rows participate. Once aggregates have been computed, HAVING can reject entire groups. COUNT(*) includes all contributing rows, while COUNT(column) counts only present values.

For teams of 2, 3, 5 and 8 people, a minimum of five leaves two teams with 13 members. Raising the minimum to six leaves one team with eight members. To count members in qualifying teams, sum their sizes in an outer query.

If the question concerns active members, apply that predicate before grouping. Otherwise inactive members could push a team past the qualification threshold.

## Interview questions

### Why not filter marks below 75 in WHERE?

That changes the population. The average then excludes poor results and no longer answers whether all assessed marks average at least 75.

### What makes a bare student name ambiguous?

Several students can belong to one group. A single unaggregated name has no defined meaning without a functional dependency or explicit choice rule.

### How do you compute the share graded?

Divide COUNT(mark) by COUNT(*) using real arithmetic and define the behavior for empty populations. When starting with a roster outer join, count actual submission IDs in the denominator.

## Revision

Filter inputs, declare the grain, compute measures and then filter groups. Record the exact denominator of every average or proportion.
