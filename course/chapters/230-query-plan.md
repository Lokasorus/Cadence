{"id": "query-plan", "p": "book", "g": "DBMS", "title": "Query optimization", "level": "Advanced", "tags": ["Reading a plan without guessing at speed", "DBMS"], "prerequisites": "Index ordering and join predicates", "related": ["indexes", "joins"], "sources": {"EXPLAIN QUERY PLAN": "https://www.sqlite.org/eqp.html", "Query Planning": "https://www.sqlite.org/queryplanner.html", "Difference between Hash Join and Sort Merge Join - GeeksforGeeks": "https://www.geeksforgeeks.org/dbms/difference-between-hash-join-and-sort-merge-join/"}, "date": "2026-12-31"}

## Reading a plan without guessing at speed

A learner's history loads slowly. The query returns only three rows, but that does not mean the engine examines three. A full scan may inspect every row and maintain a temporary sort. Query optimization starts by comparing the result contract with the work implied by the plan.

In SQLite EXPLAIN QUERY PLAN describes a high-level access strategy. SCAN may refer to a table or an index traversed broadly. SEARCH usually indicates a constrained subset. A covering index contains all columns the query requires. A temporary B-tree can indicate sorting or duplicate removal. Exact wording can change between versions. Avoid making user-facing code depend on the diagnostic text.

Compare one change at a time. Confirm identical ordered results and measure using representative data. A plan describes intent and is not a wall-clock benchmark.

```dot
"Slow history query" -> "Inspect access and sort" -> "Index learner and day" -> "Compare answers" -> "Measure representative load"
```

## Worked example

Insert 2,000 events. Learners repeat every 20 rows. Learner 7 owns days 7, 27 and so on up to 1987. The newest three are 1987, 1967 and 1947. An index on learner then day descending places them at the start of one contiguous range.

## Implementation

Save as `query-plan.py` and run `python query-plan.py` with Python 3.11 or newer.

```python
import sqlite3
db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE event(learner INTEGER,day INTEGER)")
db.executemany("INSERT INTO event VALUES(?,?)",((d%20,d) for d in range(2000)))
query = "SELECT day FROM event WHERE learner=? ORDER BY day DESC LIMIT 3"
def inspect():
    plan = db.execute("EXPLAIN QUERY PLAN "+query,(7,)).fetchall()
    return [row[-1] for row in plan],db.execute(query,(7,)).fetchall()

old,before = inspect()
db.execute("CREATE INDEX recent ON event(learner,day DESC)")
new,after = inspect()
assert before==after==[(1987,),(1967,),(1947,)]
print("recent selected",any("recent" in row for row in new))
print(after)
db.close()
```

```text
recent selected True
[(1987,), (1967,), (1947,)]
```

## Reading the result

Inspect old and new in a debugger or print both to see the local strategy. The small fixture normally uses the named index after creation. A covering range lookup can descend the tree and stop after three rows. Index construction and ongoing writes have a cost. If most rows match and many unindexed columns are requested, a full scan can legitimately win.

## A second case · Join algorithms and cost

A nested loop can scan the inner input once per outer row. A hash join organizes one input into buckets by an equality key and probes those buckets from the other input. A merge join advances through sorted inputs, potentially avoiding a separate sort when indexes supply the ordering.

For 80 outer rows and 50 inner rows, a full nested scan tests 4000 pairs. An ideal hash join performs 50 build operations and 80 probes. Both still have to emit every matching pair.

Repeated keys may produce thousands of output rows. If the hash table exceeds memory, partitioning or spilling can dominate the apparent savings.

## Interview questions

### Why could a plan change without a query change?

Data volume, distribution, collected statistics, SQLite versions and available indexes influence estimated costs. Retest after significant distribution changes.

### Why avoid wrapping the indexed day in an arbitrary function?

A normal index stores the original day order. A transformed predicate may require a scan. Reformulate as bounds on the stored value or consider a matching expression index.

### How would you compare two indexes?

Use identical fixtures and parameters, verify results, measure warm and cold runs separately and include mutation cost. Report tail latency and storage as well as a median.

## Revision

Start with the required output. Examine access, ordering and intermediate work. Verify equality before treating a changed plan as an improvement.
