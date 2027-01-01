{"id": "mern-race-test", "p": "mern", "g": "MERN full stack", "module": "MERN testing and projects", "title": "Concurrency regression tests", "level": "Advanced", "tags": ["Force two stale observations before either writer commits", "MERN testing and projects"], "prerequisites": "Atomic writes and asynchronous coordination", "related": ["mern-atomic", "mern-db-tests"], "sources": {"Atomicity and Transactions - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/core/write-operations-atomicity/", "Assert | Node.js v26.15.1 Documentation": "https://nodejs.org/api/assert.html", "Using promises - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises", "MongoMemoryServer | mongodb-memory-server": "https://typegoose.github.io/mongodb-memory-server/docs/api/classes/mongo-memory-server/"}, "date": "2027-01-01", "project": true}

## Force two stale observations before either writer commits

A team fixed an oversold workshop and added a test that launches two promises. It passes most days even when the old defect returns. The second operation sometimes starts reading after the first has already written. In that schedule the broken implementation happens to work. Reproduce the disputed ordering deliberately before checking the fix.

A concurrency invariant is a property that must hold regardless of which participant wins. With one available place the number of successful reservations is one, the remaining balance is zero and one learner is stored. A synchronization barrier holds participants until a required number have arrived. Here the barrier makes both participants finish a preliminary read before either can attempt a write.

## Establish a negative control

Run the same schedule against an isolated example with only an ID filter. Both clients observed a place and both can decrement. The negative control must reproduce the invalid balance. Reset the fixture completely and change only the predicate of the update. The corrected version includes the current remaining capacity in the database condition. The preliminary read is retained only to prove it cannot decide the outcome.

```dot
"Read A sees 1" -> "Barrier" [label="wait"]
"Read B sees 1" -> "Barrier" [label="release both"]
"Barrier" -> "ID filter" [label="control"]
"Barrier" -> "Guarded filter" [label="corrected"]
"ID filter" -> "Two successes"
"Guarded filter" -> "One success"
```

## Worked example

The control starts at one and applies two decrements, ending at negative one. The guarded run starts from a new document. The first successful write changes remaining from one to zero. The next update matches no document. Repeating this guarded case five times exercises cleanup and outcome checks. The winning learner can differ and is deliberately absent from the expected output.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-race-test`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks. The first run downloads and caches MongoDB 8.3.16 for your platform and can require substantial disk space and network access. The program starts a real disposable database on loopback and stops it in cleanup. Allow extra time for the first run. Output below excludes download progress.

@@project

```text
control 2,-1
guarded five times 1,0
```

## Reading the result

The barrier turns the stale observation into a test condition instead of a timing guess. The timeout is a diagnostic for missing participants. It does not define when the writers may proceed. A failed database call still rejects the trial. The unguarded code is confined to a disposable negative control and should never be used to reserve real inventory.

Five runs cannot prove correctness for every distributed failure. They verify a specific regression on one MongoDB server. Cover duplicate operation IDs, missing responses and process replacement separately. The atomic conditional write is what enforces the invariant for this document.

## Interview questions

### Why not insert a fixed sleep before updating?

CPU load and I/O latency can still change the order. A barrier states exactly which observation must happen first. Retain a deadline so test failures cannot wait forever.

### Why test the broken variant?

It demonstrates that the fixture reaches the original failure. If the control unexpectedly passes, inspect whether an upstream lock or sequential execution is hiding the interleaving.

### What if reservations and capacity are stored separately?

The single-document guard still protects capacity, but a failed reservation insert can strand a place. Add a transaction or recovery protocol and inject a failure between the writes.

## Revision

Specify invariants, force the relevant schedule and verify the stored outcome independently of the winner. Treat negative controls as disposable test code.
