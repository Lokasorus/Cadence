{"id": "mern-atomic", "p": "mern", "g": "MERN full stack", "module": "MongoDB and Mongoose", "title": "Atomic updates and concurrency", "level": "Advanced", "tags": ["Reserve the last study slot exactly once", "MongoDB and Mongoose"], "prerequisites": "Conditional requests, MongoDB updates and promises", "related": ["mern-conditional", "mern-access-patterns"], "sources": {"Atomicity and Transactions - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/core/write-operations-atomicity/", "How to Use `findOneAndUpdate()` in Mongoose - Mongoose v9.14.2": "https://mongoosejs.com/docs/tutorials/findoneandupdate.html", "MongoMemoryServer | mongodb-memory-server": "https://typegoose.github.io/mongodb-memory-server/docs/api/classes/mongo-memory-server/"}, "date": "2027-01-01", "project": true}

## Reserve the last study slot exactly once

Two learners see one remaining place. Each reads the session, checks that remaining is positive and sends an update. With a separate read and unconditional decrement both requests can act on the same old observation. A negative inventory is possible even though each application check looked correct.

MongoDB applies a single document write atomically. Include the business precondition in the write filter so it must still match when the write occurs. Combine the decrement and membership change in that same update. No handler needs to decide based on a previous read. A result with matchedCount zero means the complete condition did not hold at the point of the update.

## State the invariant

A one-place session starts with remaining one and an empty member list. Each successful reservation consumes one place and records one distinct learner. The document should always satisfy

```math
\mathrm{remaining} + \lvert\mathrm{members}\rvert = \mathrm{capacity}
```

The filter tests positive remaining places and absence of this learner. The second condition matters even for a session with spare capacity. Adding an existing member to a set would otherwise leave membership unchanged while the decrement consumed another place.

```dot
"Reader A" -> "Conditional update" [label="same session"]
"Reader B" -> "Conditional update" [label="same session"]
"Conditional update" -> "First writer" [label="remaining 1"]
"First writer" -> "Remaining 0" [label="add member"]
"Remaining 0" -> "Other writer" [label="predicate fails"]
```

## Worked example

Launch eight competing reservations for one session with one seat. The order is intentionally unspecified. The first matching write inserts one learner and decreases remaining to zero. Every other write loses its match. Assert seven rejections, one accepted learner and a zero balance. A second session with capacity two checks a repeated reservation by the same learner while space is still available.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-atomic`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks. The first run downloads and caches MongoDB 8.3.16 for your platform and can require substantial disk space and network access. The program starts a real disposable database on loopback and stops it in cleanup. Allow extra time for the first run. Output below excludes download progress.

@@project

```text
accepted 1 rejected 7
second balance 1
```

## Reading the result

The output is deterministic even though the winner can change. Checking only the number of successful responses would miss a storage bug, so the test also reads the committed document and reconciles it against the winning input. The second case exposes a missing duplicate predicate independently of the full-session check.

A compact membership array is appropriate for a bounded workshop. A very large event can make a single document a contention point. A design with separate reservation documents needs an alternative coordinated write strategy and uniqueness enforcement. External notifications must wait for a confirmed outcome.

## Interview questions

### Does a zero match mean the session is full?

It could also mean a missing session or an existing member. Read the current authorized state if the UI needs a reason. That later observation may already have changed.

### Why not rely only on addToSet?

It prevents duplicate array values but cannot condition the separate increment by itself. Put the membership condition in the filter and keep both changes in one update.

### What if the winning response is lost?

A repeat can find existing membership and return the recorded reservation to the same caller. For a richer response store an operation identity and its outcome. Avoid treating a timeout as proof that no place was consumed.

## Revision

Put the capacity and membership checks inside the write. Mutate coupled fields together and reconcile stored state with concurrent outcomes. Test retries while capacity remains.
