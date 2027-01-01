{"id": "mern-db-tests", "p": "mern", "g": "MERN full stack", "module": "MERN testing and projects", "title": "MongoDB integration tests", "level": "Advanced", "tags": ["Test a uniqueness rule against the database that enforces it", "MERN testing and projects"], "prerequisites": "Compound indexes, owners and isolated fixtures", "related": ["mern-explain", "mern-notes-repository"], "sources": {"Unique Indexes and Duplicate Values - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/core/index-unique/", "Indexes for Query Optimization - Node.js Driver - MongoDB Docs": "https://www.mongodb.com/docs/drivers/node/current/indexes/", "Create a MongoClient - Node.js Driver - MongoDB Docs": "https://www.mongodb.com/docs/drivers/node/current/connect/mongoclient/", "MongoMemoryServer | mongodb-memory-server": "https://typegoose.github.io/mongodb-memory-server/docs/api/classes/mongo-memory-server/"}, "date": "2027-01-01", "project": true}

## Test a uniqueness rule against the database that enforces it

A mock repository refuses a duplicate task title. The real application still creates duplicates because the database migration never installed its unique index. A useful integration test exercises the actual mechanism being relied on. Here that mechanism is a compound unique index covering an owner and a normalized title.

State the rule carefully. Grid and padded uppercase GRID collide for one learner under the application's normalization rule. Two different learners may both add Grid. A unique index on title alone is too strict, while a nonunique index on both fields is too permissive. Test both directions before accepting a schema change.

## Own the lifetime of the fixture

The program starts an isolated MongoDB process, creates a fresh database and installs the index before inserting records. The normalized title is produced by one helper. The test inspects the actual index definition and then attempts writes. Metadata establishes that the expected database object exists. Behavior establishes that it enforces the intended rule.

```dot
"Empty collection" -> "Unique owner and key" [label="await index"]
"Unique owner and key" -> "A grid" [label="accept"]
"A grid" -> "A GRID" [label="duplicate rejected"]
"A grid" -> "B grid" [label="independent owner"]
"B grid" -> "Two records" [label="read back"]
```

## Worked example

Insert learner A's Grid. Attempt another A record with the same normalized title and expect the driver's duplicate-key error. Insert the same title for B and expect success. Try changing B's owner to A without changing its key. The index must also reject that update. Read back the records and confirm that B still owns its document and no duplicate was created.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-db-tests`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks. The first run downloads and caches MongoDB 8.3.16 for your platform and can require substantial disk space and network access. The program starts a real disposable database on loopback and stops it in cleanup. Allow extra time for the first run. Output below excludes download progress.

@@project

```text
unique_owner_title A,B
duplicate insert and update rejected
```

## Reading the result

A broad assertion expecting any rejection would also pass when the database was unavailable. The predicate requires both the duplicate category and the affected key pattern. Removing the unique option breaks the metadata assertion. Changing the normalization breaks the behavior assertion. Use those two deliberate variations to see what the test observes.

The experiment assumes a simple case-folding rule and trusted owner strings. A production migration must decide how to merge existing duplicates before the index build. Reuse the deployment migration in integration tests whenever feasible so the test cannot accidentally install a different definition.

## Interview questions

### Why sort the final read?

A collection scan without an order does not promise a particular row sequence. Specify the order or compare sets when order is irrelevant. Index creation can change the observed traversal.

### Can a unique index reject two different titles by mistake?

A normalization policy can map distinct display strings to one key. Test the agreed locale and whitespace examples and communicate that policy to users.

### Should every unit test start MongoDB?

No. Keep title normalization cases in a fast pure suite. Reserve real database tests for index enforcement, query behavior, transactions and driver-specific outcomes.

## Revision

Test the real storage contract. Verify the installed key pattern, both allowed and denied operations and the persisted result. Require a precise failure reason.
