{"id": "devops-database-isolation", "p": "devops", "g": "DevOps and testing", "module": "Integration testing", "title": "Database isolation and cleanup", "level": "Intermediate", "tags": ["Let two tests use the same task ID safely", "Integration testing"], "prerequisites": "MongoDB collections and asynchronous cleanup", "related": ["mern-db-tests", "devops-fixtures"], "sources": {"Databases and Collections - Node.js Driver - MongoDB Docs": "https://www.mongodb.com/docs/drivers/node/current/databases-collections/", "MongoMemoryServer | mongodb-memory-server": "https://typegoose.github.io/mongodb-memory-server/docs/api/classes/mongo-memory-server/", "Unique Indexes and Duplicate Values - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/core/index-unique/"}, "date": "2027-01-01", "project": true}

## Let two tests use the same task ID safely

A database suite passes when run one case at a time. Under parallel execution one test sees a duplicate key and the other sometimes loses a record midway through a read. Both use a task called Grid with ID one. Each also empties the same collection at the end. Cleanup is occurring exactly as written and is itself a source of interference.

Start by defining ownership. A suite can share one disposable database process to reduce startup cost while giving each case its own database namespace. The process supplies the same storage behavior and protocol. The namespaces separate fixture records and indexes. Generate an unambiguous name per case and retain a handle to the exact database created for it.

## Put cleanup next to allocation

Acquire the fixture, run assertions and release the resource in a finally block. A test assertion can throw before the last line of a happy path. Cleanup must still run. When cases execute concurrently wait for all of them to settle before shutting down shared resources. Otherwise one early failure could stop the server underneath another test.

The diagram branches after server startup. Both cases create a real unique constraint on title and insert the same key. Neither may see its neighbor's note. Only the disposable instance created inside this program is touched. Do not pass an existing database address to this exercise.

```dot
"Temporary MongoDB" -> "Case A database"
"Temporary MongoDB" -> "Case B database"
"Case A database" -> "Grid id 1" [label="note A"]
"Case B database" -> "Grid id 1 B" [label="note B"]
"Grid id 1" -> "Release A"
"Grid id 1 B" -> "Release B"
"Release A" -> "Check namespaces"
"Release B" -> "Check namespaces"
```

## Worked example

Open two generated databases A and B on a fresh process. Insert one task into each, both with the same ID and title. Read the notes. The first should contain A and the second B. Try a different ID with the same title inside each database. The unique index must reject both with database error 11000.

A third case raises a deliberate application error after seeding. The wrapper should preserve that error and remove the case database. List databases afterward and verify that none of the three generated names remain. This directly tests teardown on a failing path.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/devops-database-isolation`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks. The first run downloads and caches MongoDB 8.3.16 for your platform and can require substantial disk space and network access. The program starts a real disposable database on loopback and stops it in cleanup. Allow extra time for the first run. Output below excludes download progress.

@@project

```text
independent notes A B
three namespaces removed
```

## Reading the result

The two duplicate attempts exercise an actual database constraint. A map indexed only by ID would have accepted the second ID and missed the production rule. Checking the error code also distinguishes duplicate rejection from a connection error.

Creating indexes repeatedly adds time. A database per worker with a carefully reset fixture can amortize that cost but increases dependence on cleanup. A separate process per test gives stronger isolation when changing server-wide settings. The outer cleanup closes the client and temporary process even after errors. Abrupt process termination can bypass finally, which is a reason to keep test infrastructure disposable.

## Interview questions

### Why can a before-each delete still fail in parallel?

Another case can insert after the delete or lose an in-flight row. Separate the data domains before choosing cleanup timing.

### Can transaction rollback replace a new database?

It helps when all operations participate in one transaction. Background workers or separate connections may commit outside that scope. Test the actual boundary or isolate the whole datastore.

### How would you reduce startup time without hiding interference?

Share a disposable process, allocate distinct case namespaces and run a shuffled or parallel suite repeatedly. If global settings change, isolate those tests in separate instances and report their cost separately.

## Revision

Share only resources safe to share. Allocate a unique namespace. Await index creation and all concurrent work. Exercise cleanup after a controlled error.
