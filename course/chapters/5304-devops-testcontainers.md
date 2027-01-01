{"id": "devops-testcontainers", "p": "devops", "g": "DevOps and testing", "module": "Integration testing", "title": "Containerized dependencies with Testcontainers", "level": "Advanced", "tags": ["Run the same repository check against a disposable container", "Integration testing"], "prerequisites": "MongoDB driver, Docker engine and async cleanup", "related": ["devops-database-isolation", "devops-health"], "sources": {"MongoDB - Testcontainers for NodeJS": "https://node.testcontainers.org/modules/mongodb/", "Wait strategies - Testcontainers for NodeJS": "https://node.testcontainers.org/features/wait-strategies/", "MongoMemoryServer | mongodb-memory-server": "https://typegoose.github.io/mongodb-memory-server/docs/api/classes/mongo-memory-server/", "Unique Indexes and Duplicate Values - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/core/index-unique/"}, "date": "2027-01-01", "project": true}

## Run the same repository check against a disposable container

The planner repository works with an in-memory fake. In staging the second task with an identical title fails. The fake stores rows by ID and knows nothing about a compound unique index. A useful integration test must create the index, use the driver's wire protocol and assert how the actual database responds.

Testcontainers is a library for allocating real dependencies during a test. The MongoDB module starts a container through a compatible engine, waits for its startup condition and exposes a connection string with the selected host and mapped port. The test controls the lifetime of the resource. It avoids a standing database whose previous contents can silently change today's result.

## Make the runtime explicit

This example has two named execution paths. The default starts a disposable MongoDB binary directly with mongodb-memory-server-core. It runs even on hosts without Docker. The container path starts the official MongoDB image through Testcontainers and uses the same repository contract. The versions deliberately differ. The checks establish the particular behaviors exercised on each version that actually runs. Full production parity needs a matching server version, settings and topology.

The diagram converges at the database driver. A failed container launch must fail that run. Automatically changing to the direct process after an engine error would hide the very integration the job was supposed to test.

```dot
"Selected mode" -> "Temporary process" [label="default"]
"Selected mode" -> "MongoDBContainer" [label="container"]
"Temporary process" -> "Driver"
"MongoDBContainer" -> "Driver" [label="mapped endpoint"]
"Driver" -> "Unique index"
"Unique index" -> "Close and stop"
```

## Worked example

For owner A insert Grid and repeat with a different generated ID. The second write should fail with 11000. For owner B the same title is valid. Query the collection and require exactly two documents. A missing index would yield three and would also fail the expected rejection.

After the default run, use `node main.mjs container` on a trusted isolated test machine with a local Docker-compatible runtime available to Testcontainers. Allow the first image pull and startup. Expect the same two rows and a container mode label. The module supplies a temporary endpoint. No manual port mapping or standing database is required. Run `node main.mjs wrong` to confirm an unsupported mode exits before allocation.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/devops-testcontainers`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks. The first run downloads and caches MongoDB 8.3.16 for your platform and can require substantial disk space and network access. The program starts a real disposable database on loopback and stops it in cleanup. Allow extra time for the first run. Output below excludes download progress.

@@project

```text
process 2 rows, duplicate rejected
```

## Reading the result

Direct connection selects the one mapped node. It avoids depending on a host resolving container-internal replica addresses. That trade-off makes this unsuitable as a test of multi-node failover. The nested cleanup stops the dependency even if client cleanup fails.

Diagnose a runtime discovery error before investigating a driver assertion. Next inspect image availability, container logs and startup wait conditions. A listening port can precede database readiness. The ping and index operation surface different failure classes. Retain the mode label in CI results so a skipped engine run is visible.

## Interview questions

### Why use a mapped endpoint?

Parallel tests can each receive a different host port. A fixed localhost port can collide and may point at the wrong host when the engine is remote.

### Does a real local process make the container test redundant?

It verifies database semantics quickly. The image path additionally verifies packaging, startup and the host mapping. Match the environment to the risk being investigated.

### How would you test a requirement for transactions during failover?

Use an appropriate replica topology and verify the application driver's retry and commit behavior under controlled member changes. A successful single-node constraint check cannot settle that question.

## Revision

Declare the dependency mode and version. Discover its endpoint after startup. Check the database's own constraint. Close the client before stopping its owner.
