{"id": "mern-notes-api", "p": "mern", "g": "MERN full stack", "module": "Express and API design", "title": "Build a versioned notes API", "level": "Advanced", "tags": ["Keep an older notes client working during a field rename", "Express and API design"], "prerequisites": "Routing, validation, conditional writes and API contracts", "related": ["mern-openapi", "mern-conditional", "mern-layers"], "sources": {"Routing · Express.js": "https://expressjs.com/en/guide/routing.html", "5.x API Reference · Express.js 5.x": "https://expressjs.com/en/5x/api.html", "Basic usage | Zod": "https://zod.dev/basics", "If-Match header - HTTP | MDN": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/If-Match"}, "date": "2027-01-01", "project": true}

## Keep an older notes client working during a field rename

The original planner sends a note as text. A new revision dashboard expects body and a revision number so it can detect conflicting edits. Renaming the field everywhere at once breaks installed clients. Duplicating the whole service per version creates another risk. A note edited in one API could appear unchanged in the other.

Define one canonical note and put the translation at the edges. Version one accepts text and returns id and text. Version two accepts body and exposes id, body and revision. Both route groups refer to the same in-memory store. A versioned URL selects a representation. A record revision identifies the state that an editor observed. These numbers have different lifetimes and different purposes.

## Specify the supported operations

Both versions can create and read. The newer version also supports replacement with a required If-Match condition. Older clients can still read the changed text. This teaching contract deliberately excludes modification from version one. A real migration must preserve any operations already promised to existing clients until their retirement. Each version validates its own payload and rejects unfamiliar fields.

```dot
"POST v1 text" -> "Canonical note" [label="translate to body"]
"POST v2 body" -> "Canonical note" [label="same store"]
"Canonical note" -> "GET v1" [label="id, text"]
"Canonical note" -> "GET v2" [label="body, revision"]
"PUT v2" -> "Canonical note" [label="if revision matches"]
```

## Worked example

Create an older note with text Grid. The server responds 201 and Location /v1/notes/1. Reading /v2/notes/1 returns body Grid with revision one. Send an update with its ETag and body Flex. The server increments the revision. Retrying with the old tag fails with 412. Follow the original Location and verify that the older client now sees text Flex. Sending a v1 payload to the v2 creation route fails without adding a note.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-notes-api`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks.

@@project

```text
new {"id":"1","body":"Flex","revision":2}
old {"id":"1","text":"Flex"}
```

## Reading the result

The cross-version read after updating is the important integration check. Two separate maps could satisfy isolated create-and-read tests within each route family while breaking the shared history. Version one's explicit projection also prevents the revision field from silently appearing in its response.

The fixture accepts one exact tag for version two and uses synchronous writes within one process. It does not persist notes, support multiple workspaces or authenticate callers. The next storage layer must preserve the comparison in an atomic database operation. Add authorization before reads and writes before exposing private notes. Keeping two adapters costs extra tests and documentation, so track actual version use when planning a retirement.

## Interview questions

### Why not store both text and body?

Two mutable copies can diverge after an edit. A canonical representation and explicit adapters keep both views consistent. Historical records with different stored formats may require a separate migration.

### What if version two supports formatting that version one cannot represent?

Define a safe downgrade view and restrict old writes that would erase formatting. Test round trips and document any unavoidable loss before rollout.

### How would you move the store to a shared database?

Use durable unique IDs and an update predicate containing workspace, note ID and expected revision. Increment the revision in the same write and test two concurrent clients. Preserve the HTTP contracts during the change.

## Revision

Version the public contract separately from the record revision. Translate through one canonical model and verify old and new clients against a shared sequence of writes.
