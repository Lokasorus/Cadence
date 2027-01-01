{"id": "mern-bson", "p": "mern", "g": "MERN full stack", "module": "MongoDB and Mongoose", "title": "BSON documents and identifiers", "level": "Intermediate", "tags": ["Find a note whose ID looks exactly right", "MongoDB and Mongoose"], "prerequisites": "JSON representations, Node promises and HTTP route parameters", "related": ["mern-notes-api", "mern-validation"], "sources": {"MongoDB BSON Types - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/reference/bson-types/", "Create a MongoClient - Node.js Driver - MongoDB Docs": "https://www.mongodb.com/docs/drivers/node/current/connect/mongoclient/", "MongoMemoryServer | mongodb-memory-server": "https://typegoose.github.io/mongodb-memory-server/docs/api/classes/mongo-memory-server/"}, "date": "2027-01-01", "project": true}

## Find a note whose ID looks exactly right

A note appears in the database viewer. The API returns its ID as a string of 24 hexadecimal characters. A developer copies that text into a query and gets no result. The characters match, but the query selected a string and the stored field contains an ObjectId. A database predicate compares typed values.

MongoDB represents documents using BSON, a binary document format with more types than JSON. The Node driver can map JavaScript dates to BSON dates and ObjectId instances to the database's identifier type. A standard collection maintains a unique index on the _id field. A driver can supply an ObjectId when inserting a document with no _id. This lab fixes the identifier so results are reproducible.

## Define the API mapping

Use a string representation at the HTTP boundary and a typed value at the database boundary. Validate the external grammar before constructing the value. A malformed parameter and a valid but missing record represent different outcomes. The first can be rejected before querying. The second requires a lookup. On the way out convert dates to an explicit UTC representation and identifiers to canonical hexadecimal text.

```dot
"URL segment" -> "Check 24 hex digits" [label="string"]
"Check 24 hex digits" -> "Reject" [label="bad input"]
"Check 24 hex digits" -> "ObjectId" [label="convert"]
"ObjectId" -> "Indexed lookup" [label="typed equality"]
"Indexed lookup" -> "DTO" [label="serialize date and id"]
```

## Worked example

Insert a task with the fixed ID ending 007 and a due date of January 5 at 09:00 UTC. Query _id using the raw text and observe no result. Construct an ObjectId from the same text and retrieve Grid. The document's due field is a Date again after decoding. Querying the valid ID ending 008 finds nothing. The short input bad fails the parser. A second insert using the original typed ID violates the unique index.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-bson`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks. The first run downloads and caches MongoDB 8.3.16 for your platform and can require substantial disk space and network access. The program starts a real disposable database on loopback and stops it in cleanup. Allow extra time for the first run. Output below excludes download progress.

@@project

```text
{"id":"650000000000000000000007","title":"Grid","due":"2027-01-05T09:00:00.000Z"}
duplicate rejected
```

## Reading the result

Two separately constructed identifiers are distinct JavaScript objects. Use their equals method or compare canonical text when testing value equality. A strict reference comparison between independently decoded objects would mislead you again.

Strings can also be legitimate primary keys. The requirement is a consistent schema and explicit conversion. Do not infer authorization from the ability to name a document. A real workspace query also constrains the authenticated owner. Treat dates representing instants separately from calendar-only deadlines where a timezone policy is required.

## Interview questions

### Does JSON preserve the original BSON types automatically?

Ordinary JSON represents these values through strings or objects chosen by the serializer. A consumer needs an agreed schema to reconstruct a Date or ObjectId. For type-preserving exports consider an explicit typed format.

### Why use a fixed ID in a test?

It makes output and duplicate cases deterministic. For application inserts use the normal identifier policy and read back the generated value from the insert result.

### Can ObjectId order replace an exact creation timestamp?

It contains time information, but ordering across clients and within one second is not a reliable business chronology. Store the event timestamp you mean and add an ID tie-breaker for stable pages.

## Revision

Inspect the stored type as well as the displayed text. Parse once at the boundary, distinguish malformed from absent and serialize deliberately.
