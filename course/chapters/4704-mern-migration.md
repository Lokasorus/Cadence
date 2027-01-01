{"id": "mern-migration", "p": "mern", "g": "MERN full stack", "module": "MongoDB and Mongoose", "title": "Schema validation and migrations", "level": "Advanced", "tags": ["Move old note text into a required body field", "MongoDB and Mongoose"], "prerequisites": "Document validation, updates and schema versions", "related": ["mern-bson", "mern-schemas"], "sources": {"Maintain Different Schema Versions - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/data-modeling/design-patterns/data-versioning/schema-versioning/", "Schema Validation - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/core/schema-validation/", "Specify JSON Schema Validation - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/core/schema-validation/specify-json-schema/", "MongoMemoryServer | mongodb-memory-server": "https://typegoose.github.io/mongodb-memory-server/docs/api/classes/mongo-memory-server/"}, "date": "2027-01-01", "project": true}

## Move old note text into a required body field

Version one of the planner stored note content in text. Version two requires body. Changing the service interface alone leaves existing records untouched. Changing database validation too early can make an older writer fail halfway through a rollout. A migration has to account for stored data and every active writer.

A schema version is a field describing the shape of one stored document. A migration transforms records from one shape to another. A collection validator checks incoming writes on the database side, including writes from clients that bypass the main service. Installing a validator does not rewrite or certify every existing record. Audit actual documents before relying on the new rule.

## Expand, transform and enforce

A live rollout first introduces readers that understand both fields and deploys writers that produce the new form. Confirm old writers are gone. Backfill records matching the old version and check for malformed exceptions. Finally enforce the new shape and retire compatibility reads. The fixture models a quiet database during this last phase. The diagram shows a repeat run selecting no migrated records.

```dot
"Version 1" -> "Eligible records" [label="check text type"]
"Eligible records" -> "Version 2" [label="copy then unset"]
"Version 2" -> "Audit" [label="verify body"]
"Audit" -> "Validator" [label="enforce writes"]
"Version 2" -> "Skip on rerun" [label="version differs"]
```

## Worked example

Start with Grid in an old note and JS in a new one. The first update pipeline sets body from the existing text field and advances the version, then removes text. The result count is one. A rerun touches zero documents. Check both records before activating validation. An old-shaped insert and an empty replacement body must now fail with database error code 121. A valid new note still succeeds.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-migration`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks. The first run downloads and caches MongoDB 8.3.16 for your platform and can require substantial disk space and network access. The program starts a real disposable database on loopback and stops it in cleanup. Allow extra time for the first run. Output below excludes download progress.

@@project

```text
changed 1 rerun 0
valid records 3
```

## Reading the result

The pipeline form matters. In an ordinary update a string beginning with a dollar sign can be stored literally instead of being interpreted as the field expression intended here. The assertion on Grid verifies the actual content. The eligibility filter deliberately skips conflicting rows that already contain both fields. The audit must flag unresolved old versions before enforcement.

A multi-document update is not one indivisible transaction across the collection. For a large live dataset, process bounded batches with progress markers, monitor contention and reconcile concurrent writes. This minimal validator allows extra fields and accepts whitespace in a nonempty string. Keep stronger application rules explicit.

## Interview questions

### Why not validate only in the application?

Multiple writers can bypass a single service's checks. The database enforces common invariants. The application can still provide more specific feedback before attempting a write.

### What makes the backfill safe to restart?

It selects old records and advances their version in the same document update. A retry skips successes. A migration that also emits external messages needs separate deduplication.

### What if an older binary must be restored?

A binary that reads only text can fail after the old field disappears. Keep a compatibility release or a tested reverse transformation and retain recoverable backups before contracting the schema.

## Revision

Inventory old shapes, support coexistence, backfill with a restartable predicate and audit the result. Enforce the final contract only after writer compatibility is established.
