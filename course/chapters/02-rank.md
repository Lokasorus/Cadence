{"id":"rank","p":"book","g":"DBMS","title":"Window functions and tied scores","level":"Intermediate","tags":["SQL","RANK","DENSE_RANK","ROW_NUMBER","CTE"],"prerequisites":"SELECT, WHERE and ORDER BY","related":["round-robin"],"sources":{"SQLite · Window functions":"https://www.sqlite.org/windowfunctions.html","GeeksforGeeks · Window functions":"https://www.geeksforgeeks.org/plsql/window-functions-in-plsql/"},"date":"2026-12-31"}

## Three different promises

Cadence wants a leaderboard per course. The designer asks for the top two. Does that mean two people, everyone occupying one of the first two places, or everyone in the two highest score bands? A tie can produce three different answers. Start by writing the product rule in a sentence before choosing the SQL function.

A grouped aggregate like `MAX(score) GROUP BY course` collapses each course to one row. A window function keeps every attempt and adds information computed in the context of neighboring rows. This matters when the caller needs a name, a score and a position together.

## How a window is evaluated

`PARTITION BY course` creates independent contests. The `ORDER BY` inside `OVER` defines the sequence used to assign positions. Equal ordering keys form **peers**. The outer `ORDER BY` controls display, so a sorted window alone gives no presentation guarantee.



```dot
"Attempts" -> "Exclude NULL scores"
 "Exclude NULL scores" -> {"DB rankings" "OS rankings"}
 {"DB rankings" "OS rankings"} -> "Filter bands" -> "Order for display"
```



Number every row from one to get `ROW_NUMBER`. The first row number of each peer group is its `RANK`. Count peer groups from one to get `DENSE_RANK`. These functions depend on the ordering. A frame such as `ROWS BETWEEN 2 PRECEDING AND CURRENT ROW` is useful for a rolling sum but does not turn a rank into a three-row competition.

## Worked example

Two DB students scored 98. They share first place. The student with 92 has two people ahead and hence occupies third place, yet only one distinct score is higher. Their dense rank is two. Another course starts at one regardless of its scores.

|Course|Student|Score|Row|Rank|Dense|
|---|---|---:|---:|---:|---:|
|DB|A|98|1|1|1|
|DB|B|98|2|1|1|
|DB|C|92|3|3|2|
|DB|D|92|4|3|2|
|DB|E|80|5|5|3|
|OS|F|76|1|1|1|

For DB, an exact limit of two gives A and B. Competition rank at most two also gives A and B here. Dense rank at most two gives A through D. To separate the first two policies, try scores 98, 95, 95. Competition rank now admits all three while a hard limit admits two.

## Implementation

Run this script in an empty SQLite database with window support. Each student has one submitted result per course. The primary key enforces that assumption. Nullable scores represent unfinished attempts.

```sql
CREATE TABLE attempt (
  course TEXT NOT NULL,
  student TEXT NOT NULL,
  score INTEGER CHECK (score BETWEEN 0 AND 100),
  PRIMARY KEY (course, student)
);
INSERT INTO attempt VALUES
  ('DB','A',98), ('DB','B',98), ('DB','C',92),
  ('DB','D',92), ('DB','E',80), ('OS','F',76), ('OS','G',NULL);

WITH positions AS (
  SELECT course, student, score,
    ROW_NUMBER() OVER (
      PARTITION BY course ORDER BY score DESC, student
    ) AS seat,
    RANK() OVER scores AS place,
    DENSE_RANK() OVER scores AS band
  FROM attempt
  WHERE score IS NOT NULL
  WINDOW scores AS (PARTITION BY course ORDER BY score DESC)
)
SELECT course, student, score, seat, place, band
FROM positions
WHERE band <= 2
ORDER BY course, seat;
```

```text
DB|A|98|1|1|1
DB|B|98|2|1|1
DB|C|92|3|3|2
DB|D|92|4|3|2
OS|F|76|1|1|1
```

## Why the tie breaker belongs in only one place

A deterministic seat needs a unique order. Here, student ID breaks ties within each course. If we added that ID to the named window too, the pair (98, A) would differ from (98, B). The database would correctly report distinct places for a competition in which the product explicitly promised ties.

The inner filter removes unfinished submissions before ranking. The outer filter removes low bands after ranking. A common mistake is to filter to one student in the inner query to show their rank. The resulting partition contains one row, so the student always sees first place.

## Cost and operational choices

A comparison sort for n attempts typically costs O(n log n). Scanning already ordered rows can reduce sorting. An index on `(course, score DESC, student)` is a candidate because it groups courses and orders the scores within each. Verify with `EXPLAIN QUERY PLAN`. Multiple window orders and the final presentation sort may still require temporary storage. A tiny fixture may favor a scan.

For a frequently refreshed public leaderboard, a cached snapshot reduces repeated sorting. It also introduces a time boundary. Publish the snapshot timestamp so readers can distinguish a delayed rank from an incorrect one.

## Interview questions

### How would you allow retries?

Give each attempt a unique ID. First reduce to the best score per student and course, then rank that result. If the submission time of the winning attempt matters, select one row with a separate window ordered by score, then time and ID.

### Can a top-two query return fewer than two rows?

Yes. A partition can have only one eligible row. A course with no finished submissions has no partition at all. Start from a course table and left join the filtered results if empty courses must appear.

### How do you test this query?

Include a tie above the cutoff, a tie across the cutoff, an unfinished submission, and two courses with identical scores. Reverse the insert order. The seat order should remain stable and ties should keep their shared rank.

## Revision

Define who competes, which rows tie, and whether the result limits people, places or distinct score bands. Filter eligibility inside the ranking query and filter computed positions outside it.
