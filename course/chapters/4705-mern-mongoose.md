{"id": "mern-mongoose", "p": "mern", "g": "MERN full stack", "module": "MongoDB and Mongoose", "title": "Mongoose schemas and middleware", "level": "Intermediate", "tags": ["Know which writes run a document hook", "MongoDB and Mongoose"], "prerequisites": "MongoDB records, JavaScript objects and callbacks", "related": ["mern-migration", "mern-middleware"], "sources": {"Schemas - Mongoose v9.14.2": "https://mongoosejs.com/docs/guide.html", "Middleware - Mongoose v9.14.2": "https://mongoosejs.com/docs/middleware.html", "Validation - Mongoose v9.14.2": "https://mongoosejs.com/docs/validation.html", "MongoMemoryServer | mongodb-memory-server": "https://typegoose.github.io/mongodb-memory-server/docs/api/classes/mongo-memory-server/"}, "date": "2027-01-01", "project": true}

## Know which writes run a document hook

A note editor uses a Mongoose model to save a trimmed title and a lowercase lookup field. The creation screen works. A bulk editor changes the title through updateOne and the old lookup value remains. Both paths use the same model, yet they trigger different middleware.

A Mongoose schema describes paths, types, validation and hooks in application code. A model is the compiled interface to a collection. A document is an instance representing one record with change tracking and instance methods. Document middleware can inspect that instance through this. Query middleware typically receives a query describing an operation. It may not have the existing document available.

## Compute before validation

The normalized field is required. A save hook that runs after validation would be too late to populate it on a new document. Register a pre-validation hook before compiling the model. Use an ordinary function so this refers to the document. The diagram contrasts document save with a query update. Even enabling update validators does not turn the query into a document save.

```dot
"New note" -> "pre validate" [label="derive lookup"]
"pre validate" -> "Validate fields" [label="required"]
"Validate fields" -> "Document save" [label="consistent"]
"Query update" -> "Stored title" [label="change one path"]
"Stored title" -> "Stale lookup" [label="hook skipped"]
"Stale lookup" -> "pre validate" [label="load and save"]
```

## Worked example

Create padded Grid. The title is trimmed to Grid and the lookup becomes grid. A blank title fails validation. Now use updateOne to set title to Flex while running update validators. Reading the document shows Flex beside grid because the independent lookup field was untouched. Saving the loaded document runs the normalization hook and repairs it to flex.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-mongoose`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks. The first run downloads and caches MongoDB 8.3.16 for your platform and can require substantial disk space and network access. The program starts a real disposable database on loopback and stops it in cleanup. Allow extra time for the first run. Output below excludes download progress.

@@project

```text
query Flex grid
saved Flex flex
```

## Reading the result

The first output deliberately demonstrates a broken invariant. The final lean read returns plain data suitable for checking the persisted fields. A lean result lacks document methods such as save. The repair uses a hydrated document because the lesson is about document middleware.

Choose one write interface for this rule. Alternatively derive both fields in a centralized atomic update or avoid storing a redundant field when read costs allow. A document read followed by save adds a round trip and needs a concurrency policy if another writer can edit the title between operations. Database-level validation remains separate.

## Interview questions

### Why would an arrow function break this hook?

It captures this from its surrounding lexical scope. Mongoose cannot bind the current document to it. Use a regular function when the middleware depends on that binding.

### Are update validators equivalent to full document validation?

They operate under different rules and commonly inspect only updated paths. A cross-field rule may miss untouched data. Test the exact write method used by the service.

### How would you enforce unique normalized titles per owner?

Generate a consistent normalized value on every write and add a compound unique index on owner and lookup. Handle duplicate-key errors from concurrent inserts. A schema's unique index declaration is not a normal field validator.

## Revision

Name the write path. Register hooks before model compilation, derive required fields early and test query updates separately from document saves.
