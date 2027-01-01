{"id": "mern-transactions", "p": "mern", "g": "MERN full stack", "module": "MongoDB and Mongoose", "title": "Sessions and transaction boundaries", "level": "Advanced", "tags": ["Commit a seat change and its reservation together", "MongoDB and Mongoose"], "prerequisites": "Atomic updates, error propagation and multiple collections", "related": ["mern-atomic", "mern-node-errors"], "sources": {"Transactions - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/core/transactions/", "Transactions - Node.js Driver - MongoDB Docs": "https://www.mongodb.com/docs/drivers/node/current/crud/transactions/", "Atomicity and Transactions - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/core/write-operations-atomicity/", "MongoMemoryReplSet | mongodb-memory-server": "https://typegoose.github.io/mongodb-memory-server/docs/api/classes/mongo-memory-replset/"}, "date": "2027-01-01", "project": true}

## Commit a seat change and its reservation together

A workshop stores remaining capacity in one collection and each reservation in another. Decrementing the counter before inserting a reservation leaves a missing place if the second operation fails. Inserting first has the opposite problem. A valid reservation can exist without a corresponding capacity change. When the two facts must agree at commit, an atomic update on only one document is insufficient.

A client session carries context for related database operations. A transaction groups operations so they commit together or abort together. In the Node driver pass the same session explicitly to every participating operation. Starting a transaction does not automatically include unrelated calls made through the same client. MongoDB transactions require a suitable deployment. This lab starts a real single-member replica set.

## Keep the callback repeatable

The driver's convenient transaction API can retry certain transient failures. Do not send an email or charge an external service inside a callback that may execute more than once. Keep the effects within the database boundary and process external work after a committed outcome. Use sequential awaits inside this transaction. The diagram shows a failure after the decrement but before insertion.

```dot
"Start transaction" -> "Conditional decrement" [label="one seat left"]
"Conditional decrement" -> "Forced failure" [label="test interruption"]
"Forced failure" -> "Abort" [label="restore seat"]
"Conditional decrement" -> "Insert reservation" [label="same session"]
"Insert reservation" -> "Commit both" [label="success"]
```

## Worked example

Seed one seat and an empty reservation collection. First simulate a failure after the conditional update. An independent read after rejection must show one seat and zero reservations. Retry normally for learner A. The remaining count becomes zero and the reservation appears. A later request from B fails the positive-capacity predicate. The original reservation must remain the only one.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-transactions`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks. The first run downloads and caches MongoDB 8.3.16 for your platform and can require substantial disk space and network access. The program starts a real disposable database on loopback and stops it in cleanup. Allow extra time for the first run. Output below excludes download progress.

@@project

```text
after abort 1,0
after commit 0,1
```

## Reading the result

The state helper runs after each operation has settled with no concurrent writers. Its two reads are separate observations and would not themselves guarantee a consistent live snapshot. Remove the session from the decrement in a disposable rerun. The injected failure can then leave the capacity changed outside the transaction. Restore the option on both operations.

Transactions add coordination, retry and resource costs. Keep them short and avoid remote calls during the transaction. A one-member replica set is sufficient for this local atomicity test. It gives no evidence about elections, replication delays or behavior during multi-node failure.

## Interview questions

### Why keep a conditional decrement inside a transaction?

The transaction groups writes but does not invent the capacity rule. A request must still establish that space remains. Check the match count before inserting.

### What if the same learner retries after an uncertain commit?

Look up a durable operation or reservation identity and reconcile the recorded result. A full seat counter alone cannot tell the original winner from a different learner.

### When could you avoid the transaction?

A bounded set of members and capacity in one document can be maintained by one conditional update. Separate records are useful when reservations grow independently or require their own query patterns.

## Revision

Pass one session through every operation, keep the transaction callback repeatable and check state after both abort and commit. Match the deployment topology to the guarantees under test.
