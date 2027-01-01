{"id": "devops-compatible-data", "p": "devops", "g": "DevOps and testing", "module": "Continuous delivery and infrastructure", "title": "Compatible database changes", "level": "Advanced", "tags": ["Keep planner titles readable across a rolling release", "Continuous delivery and infrastructure"], "prerequisites": "MongoDB updates and concurrent writers", "related": ["devops-migration-tests", "mern-conditional", "devops-delivery"], "sources": {"Parallel Change": "https://martinfowler.com/bliki/ParallelChange.html", "Maintain Different Schema Versions - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/data-modeling/design-patterns/data-versioning/schema-versioning/", "Ensuring rollback safety during deployments | AWS Builder Center": "https://aws.amazon.com/builders-library/ensuring-rollback-safety-during-deployments/", "Databases and Collections - Node.js Driver - MongoDB Docs": "https://www.mongodb.com/docs/drivers/node/current/databases-collections/", "MongoMemoryServer | mongodb-memory-server": "https://typegoose.github.io/mongodb-memory-server/docs/api/classes/mongo-memory-server/"}, "date": "2027-01-01", "project": true}

## Keep planner titles readable across a rolling release

The planner is renaming a stored field from title to label. A new application writes only label. During a rolling deployment an old process reads title and displays an empty task. Changing every record at once is equally risky because an earlier binary may still be serving requests. Plan which versions can read and write at every transition.

An expand-and-contract migration introduces a compatible representation, moves behavior and data, then retires the old form after consumers have moved. A temporary dual writer updates both names in one document operation. A backfill copies the current value for existing rows. A reconciliation query checks whether the two representations disagree. Removing the original field is a later decision with its own rollback implications.

## Choose the source of truth during overlap

While old writers remain, title is authoritative because those writers update only title. A new reader blindly preferring label could return a stale value. Upgrade writers first, drain old writers and reconcile from the authoritative value before switching readers. Keep dual writes during the rollback window. A supported earlier application must still be able to read a new write.

Follow the diagram through a deliberately introduced mismatch. The migration uses a server-side update pipeline so each document copies its own current title. A client-side scan followed by a delayed unconditional write could overwrite a newer update. Atomicity of one document does not turn the entire collection migration into one transaction.

```dot
"Old title" -> "Backfill label"
"Backfill label" -> "Old writer edits title"
"Old writer edits title" -> "Mismatch"
"Mismatch" -> "Retire old writers"
"Retire old writers" -> "Reconcile"
"Reconcile" -> "Read label and dual write"
```

## Worked example

Seed Grid and Flex in the old shape. A first pass adds two labels and a repeat changes zero documents. Simulate a late old writer renaming Grid to CSS Grid. The document now contains title CSS Grid and label Grid. A label-first reader returns stale text. Count one mismatch. After retiring the old writer run reconciliation again and require one update.

A new writer changes the task to Layout and increments its revision only if the expected revision still matches. Reading either field must return Layout. Then remove title from one synthetic example to demonstrate why the earlier reader would no longer work after contraction.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/devops-compatible-data`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks. The first run downloads and caches MongoDB 8.3.16 for your platform and can require substantial disk space and network access. The program starts a real disposable database on loopback and stops it in cleanup. Allow extra time for the first run. Output below excludes download progress.

@@project

```text
old reader CSS Grid premature new reader Grid
compatible Layout 3
old reader incompatible after contraction
```

## Reading the result

The second repair changes exactly one row because an old writer created drift after the first pass. The conditional update then rejects a stale revision. The final removal is a destructive demonstration inside a database created and discarded by this script. A real migration would wait for evidence that no supported reader, export, background worker or rollback target needs the old field.

Backfill large collections in bounded batches. Monitor write latency, replication lag and mismatch counts. The additional field costs storage and dual writes add maintenance work. Keep an owner and a retirement criterion so the transitional code does not become permanent by accident.

## Interview questions

### Why can a fallback reader still show stale data?

Both fields may exist and disagree. During overlap read from the representation still updated by every writer. Switch after writer retirement and reconciliation.

### Is a second backfill safe?

This particular copy is idempotent while title remains authoritative. Repeating it after label becomes authoritative could undo legitimate changes. Tie the migration to its phase.

### What would block rollback to an older binary?

Removing a required field or changing its meaning can make old reads unsafe. Keep compatible writes during the rollback window and test both versions against representative data before contraction.

## Revision

Expand first. Establish one authoritative value. Drain old writers, reconcile and verify both readers. Retire the legacy field only after rollback dependencies expire.
