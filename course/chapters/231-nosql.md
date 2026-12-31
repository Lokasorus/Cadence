{"id": "nosql", "p": "book", "g": "DBMS", "title": "NoSQL", "level": "Intermediate", "tags": ["Modeling around an access pattern", "DBMS"], "prerequisites": "Keys, documents and replication", "related": ["models", "dbms"], "sources": {"Data Replication in DBMS - GeeksforGeeks": "https://www.geeksforgeeks.org/dbms/data-replication-in-dbms/", "DBMS Tutorial - GeeksforGeeks": "https://www.geeksforgeeks.org/dbms/dbms/", "InterviewBit · DBMS": "https://www.interviewbit.com/blog/web-stories/dbms-interview-questions-for-beginners-to-experts/"}, "date": "2026-12-31"}

## Modeling around an access pattern

A learner opens a course home page that needs a title and an ordered list of lessons. A document keyed by course can serve this bounded aggregate in one lookup. An instructor's question “which courses use this lesson?” points in the opposite direction. Without an additional index the store may have to inspect every course.

NoSQL covers several families. A key-value store retrieves a value by identifier. A document database typically exposes fields inside structured values. Wide-column systems organize related rows around partition keys and clustering order. A graph model represents edges explicitly for traversal. Transaction scope, query power and consistency depend on the particular engine.

Embedding works when data is read together and changes together. Referencing a shared lesson avoids updating many copies of its text. An inverted index from lesson to course IDs can make reverse lookup fast, at the cost of maintaining another representation.

```dot
"Course ID" -> "Course document" -> "Ordered lesson IDs"
"Lesson ID" -> "Reverse index" -> "Course IDs"
"Course edit" -> {"Course document" "Reverse index"}
```

## Worked example

Both OS and DB include a shared introduction. DB later replaces the introduction with an indexes lesson. An append-only reverse index would still claim DB includes the introduction. Compute removed and added IDs from the previous and next document, then apply both changes.

## Implementation

Save as `nosql.py` and run `python nosql.py` with Python 3.11 or newer.

```python
from collections import defaultdict

courses = {}
reverse = defaultdict(set)
def replace(course,lessons):
    old = set(courses.get(course,()))
    new = set(lessons)
    if len(new)!=len(lessons):
        raise ValueError("duplicate lesson")
    for key in old-new:
        reverse[key].discard(course)
    for key in new-old:
        reverse[key].add(course)
    courses[course] = tuple(lessons)

replace("OS",["intro","paging"])
replace("DB",["intro","keys"])
print(sorted(reverse["intro"]))
replace("DB",["keys","indexes"])
print(sorted(reverse["intro"]),courses["DB"])
assert reverse["intro"]=={"OS"}
assert reverse["keys"]=={"DB"}
```

```text
['DB', 'OS']
['OS'] ('keys', 'indexes')
```

## Reading the result

The document preserves order while the reverse index uses sets for membership. A replacement costs expected O(old length + new length). Retrieving k courses costs at least O(k) to return them. The example models a single in-memory writer. A crash between separate persistent writes would require atomic multi-record transactions or versioned events and reconciliation.

## A second case · Replication, partitioning and NoSQL

Partitioning decides which group owns each key. Replication decides how many copies each group maintains. Choose a data model around the operations that must be efficient and the invariants that need coordination. A document can keep a whole order together, while relational joins can combine independently maintained facts.

Spread 120 records evenly across seven shards. One shard holds 18 and six hold 17. Storing three copies of each record needs 360 row copies regardless of how many shards divide the primary data.

Equal row counts do not ensure equal request rates. A single popular key can saturate one shard while other machines remain idle.

## Interview questions

### Why avoid embedding every learner activity in the course document?

The document grows without bound and unrelated users compete to update the same object. Store activity separately under keys matching the main queries.

### Does replication divide the dataset into independent parts?

Replication creates additional copies. Partitioning divides responsibility among shards. A system can use both with replicas for each shard.

### What should decide between relational and document storage?

Compare transaction boundaries, common read shapes, update fan-out and unpredictable future queries. A relational join may be cheaper than maintaining several inconsistent projections.

## Revision

Draw each important lookup in both directions. Identify the authoritative representation and how derived indexes recover after a partial update.
