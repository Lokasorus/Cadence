{"id": "mern-notes-repository", "p": "mern", "g": "MERN full stack", "module": "MongoDB and Mongoose", "title": "Build a searchable notes repository", "level": "Advanced", "tags": ["Search one learner's notes and reject a stale edit", "MongoDB and Mongoose"], "prerequisites": "Compound indexes, version checks and cursor pagination", "related": ["mern-notes-api", "mern-explain", "mern-atomic"], "sources": {"Compound Indexes - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/core/indexes/index-types/index-compound/", "cursor.sort() (mongosh method) - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/reference/method/cursor.sort/", "Atomicity and Transactions - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/core/write-operations-atomicity/", "Data Modeling in MongoDB - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/data-modeling/", "MongoMemoryServer | mongodb-memory-server": "https://typegoose.github.io/mongodb-memory-server/docs/api/classes/mongo-memory-server/"}, "date": "2027-01-01", "project": true}

## Search one learner's notes and reject a stale edit

The versioned notes service needs a storage layer that returns only the caller's records, pages in a repeatable order and edits the intended revision. A function that accepts an arbitrary database filter gives callers the power to omit the workspace constraint. A more useful repository exposes a few operations with the workspace scope already bound.

This project implements exact word search. It lowercases a note and extracts distinct runs of ASCII letters and digits. Searching grid matches Grid basics but does not match Gridlines. Store the derived words alongside the original body. An index on owner, words and the ordering ID supports the intended query pattern. Because words is an array the index is multikey. Each note can contribute several index entries. A query plan should be checked for realistic vocabulary and sort behavior.

## Keep the search index consistent with edits

Changing the body must change the words used to find it. The repository computes both representations from the same normalized input and installs them in one conditional update. The predicate includes owner, ID and observed revision. A stale or out-of-scope edit reports no match. The service above the repository can decide what to disclose without revealing another learner's record.

```dot
"Bound owner" -> "Search" [label="one word and cursor"]
"Search" -> "IDs in order" [label="look ahead one"]
"Bound owner" -> "Edit" [label="id and revision"]
"Edit" -> "Store body and words" [label="matches"]
"Edit" -> "No match" [label="stale or absent"]
"Store body and words" -> "Search" [label="new membership"]
```

## Worked example

Owner A has Grid basics, Grid notes and Gridlines. Owner B also has a note containing Grid. A search for GRID returns ID 1 then ID 3 in one-row pages. It excludes Gridlines and B's note. Attempt an edit on B's ID through A's repository. The update matches nothing. A valid edit changes ID 1 to Flex basics. Repeating the old revision fails. The next Grid search starts at ID 3, while Flex finds the updated note.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-notes-repository`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks. The first run downloads and caches MongoDB 8.3.16 for your platform and can require substantial disk space and network access. The program starts a real disposable database on loopback and stops it in cleanup. Allow extra time for the first run. Output below excludes download progress.

@@project

```text
pages 1 3
updated {"_id":1,"revision":2,"body":"Flex basics"}
```

## Reading the result

The code assumes positive numeric IDs issued by a trusted allocator and a trusted owner supplied by the authenticated service. This lab uses fixed values for both. The public response omits owner and token details. The projection does not replace the owner predicate. Check the two separately. A one-row page deliberately forces the continuation case on a small dataset.

A simple word array increases write cost and handles neither linguistic stemming nor non-ASCII text properly. A larger application needs a documented tokenizer and index migration when its behavior changes. Keep the original body so a new index can be reconstructed. For ranked or fuzzy searches, compare a dedicated search service with these exact-match semantics.

## Interview questions

### Why query for one more row than the page size?

It distinguishes a full final page from a page with successors without counting every match. The continuation identifies the last delivered item. Reset it when changing the search term.

### What happens if the word index is updated separately?

A failure can leave a new body searchable only by old words. Storing both fields in a single update avoids that local inconsistency. An external index needs explicit delivery and reconciliation.

### How would you link this repository to the API?

Resolve identity from a verified session, bind the authorized workspace, validate route and version inputs and translate the repository outcome into the versioned representation. Repeat the competing-writers test through HTTP as well as directly against the database.

## Revision

Bind the scope once, define the search grammar, update derived fields with the record and page by a stable key. Test cross-owner exclusion and stale revisions alongside search results.
