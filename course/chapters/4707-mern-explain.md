{"id": "mern-explain", "p": "mern", "g": "MERN full stack", "module": "MongoDB and Mongoose", "title": "Compound indexes and explain plans", "level": "Advanced", "tags": ["Prove what an index saved on a planner query", "MongoDB and Mongoose"], "prerequisites": "Compound indexes, sorting and query filters", "related": ["mern-access-patterns", "mern-cursor"], "sources": {"Compound Indexes - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/core/indexes/index-types/index-compound/", "Explain Results - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/reference/explain-results/", "cursor.sort() (mongosh method) - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/reference/method/cursor.sort/", "MongoMemoryServer | mongodb-memory-server": "https://typegoose.github.io/mongodb-memory-server/docs/api/classes/mongo-memory-server/"}, "date": "2027-01-01", "project": true}

## Prove what an index saved on a planner query

The next-tasks endpoint returns five items from a large collection. A developer sees five documents in the response and assumes the database examined just five. Another proposes indexing every field. An execution plan provides a way to inspect actual work on a specific dataset before adding write overhead.

A compound index stores keys ordered by several fields. Here the query fixes owner and done, then asks for ascending day and ID. With equalities at the front the matching keys occupy a bounded range ordered by the remaining fields. Reading in that order lets the server stop once it has enough answers. An explicit sort on an unindexed scan may need to inspect the entire candidate population first.

## Compare controlled alternatives

Explain with executionStats runs the query plan and reports statistics. Compare nReturned, totalKeysExamined and totalDocsExamined. A key is an index entry while a document is the stored record. Neither count is a wall-clock duration. The lab uses hints to force two alternatives for the same request. Hints here provide experimental control. An ordinary unhinted workload may select a different plan.

```dot
"Same query" -> "Natural scan" [label="force collection"]
"Same query" -> "Compound index" [label="force due order"]
"Natural scan" -> "Inspect 1000" [label="filter and sort"]
"Compound index" -> "Fetch titles" [label="five matches"]
"Inspect 1000" -> "Same five"
"Fetch titles" -> "Same five"
```

## Worked example

Create 1000 tasks in increasing day order across ten owners. Every even ID is open. Owner 3 has IDs 3, 13 and so on, all odd, so that group would have no open work. Select owner 2 instead. Its first five qualifying IDs are 2, 12, 22, 32 and 42. The query requests title too. That field is absent from the index and requires document reads even on the indexed path.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-explain`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks. The first run downloads and caches MongoDB 8.3.16 for your platform and can require substantial disk space and network access. The program starts a real disposable database on loopback and stops it in cleanup. Allow extra time for the first run. Output below excludes download progress.

@@project

```text
scan 5 1000
index 5 5
```

## Reading the result

The first number on each line is the answer size. The second is the document count examined. On this fixture the range scan needs only the requested records. The exact work can change with the server version, predicate, distribution and projection. A missing named hint fails instead of quietly inventing an index.

A covered plan could avoid document fetches by including every necessary field. Appending long titles to the index consumes storage and increases update costs. Compare representative query frequencies, index size and write latency. The synthetic owners are correlated with completion deliberately to include an empty case. Real traffic requires additional distributions.

## Interview questions

### Why can an index scan examine many keys but few documents?

It can reject candidates using indexed values before fetching documents. Inspect both counts. Low document reads alone can hide expensive key traversal.

### Can the same index sort all owners by day?

The leading owner field groups owners before dates. Without a fixed owner the global ordering differs. Reevaluate the index for that separate access pattern.

### How would you decide whether the optimization matters?

Compare unhinted execution plans and repeated latencies on representative data, including writes and cold caches. The forced comparison shows a possible reduction in work without proving a production latency gain.

## Revision

Compare identical results before comparing costs. Distinguish index keys, document reads and elapsed time. Account for the footprint of every added index.
