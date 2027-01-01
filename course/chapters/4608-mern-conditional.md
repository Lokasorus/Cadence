{"id": "mern-conditional", "p": "mern", "g": "MERN full stack", "module": "Express and API design", "title": "Idempotent writes and conditional updates", "level": "Advanced", "tags": ["Separate a retried creation from a stale edit", "Express and API design"], "prerequisites": "HTTP methods, replay and version comparison", "related": ["mern-resources", "mern-optimistic"], "sources": {"If-Match header - HTTP | MDN": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/If-Match", "ETag header - HTTP | MDN": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/ETag", "IETF · RFC9110": "https://www.rfc-editor.org/rfc/rfc9110.html", "POST request method - HTTP | MDN": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/POST"}, "date": "2027-01-01", "project": true}

## Separate a retried creation from a stale edit

A mobile connection drops after the planner creates a note. Retrying POST could create a duplicate. Meanwhile two editors open the same note. If the second saves after the first, blindly accepting it could erase the newer text. These are distinct problems. Creation needs to recognize a repeated operation. Editing needs to recognize a stale representation.

The demonstration defines an application-specific Idempotency-Key header. Within one fixed client scope the first valid creation stores the normalized input and response. A retry with the same key and input returns the saved outcome. Reusing the key for different content returns 409. For an edit the server sends a strong entity tag representing the resource version. The caller supplies that observed tag with If-Match.

## Make comparison and change one decision

For this focused API accept exactly one strong numeric tag per edit. A missing precondition receives 428. A valid but obsolete tag receives 412. The comparison, replacement and version increment run synchronously in one handler. No other handler can interleave during those statements. A database-backed implementation needs an atomic conditional update instead of relying on JavaScript execution order.

```dot
"Create K" -> "Note 1 v1" [label="first request"]
"Replay K" -> "Note 1 v1" [label="stored response"]
"Note 1 v1" -> "Edit A" [label="matches v1"]
"Edit A" -> "Note 1 v2" [label="commit"]
"Note 1 v2" -> "Edit B rejected" [label="still offers v1"]
```

## Worked example

POST Grid with key K and repeat it. Both responses identify note 1. Reuse K for Trees and observe conflict. Two edits then present the first response's tag. One changes the title and advances the version. The other sees a different current tag and fails. The test verifies exactly one winner without assuming which request arrives first.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-conditional`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks.

@@project

```text
notes 1 edits 200,412 version 2
```

## Reading the result

The creation replay retains its original response because the edit replaces the record instead of mutating the stored snapshot. A caller needing the latest state must read again. The numeric tag assumes every representation change advances the version and that IDs are never recycled within this fixture.

For multiple instances persist the operation key under an owner and endpoint, associate it with normalized input and commit the replay record with the write. Define retention and in-progress behavior. The in-memory example loses its history on restart and does not implement the full HTTP list and wildcard conditional grammar.

## Interview questions

### Why not use the task title as the key?

Two legitimate tasks can share a title. The caller generates an operation identity once per intended creation and reuses it for retries only.

### Should a client automatically retry a 412 with the latest tag?

Doing so can overwrite somebody else's work. Read the current record and merge or ask for a decision before submitting a new condition.

### What if the first update succeeded but the response disappeared?

Repeating the old condition can yield 412 even for the original writer. Read the current representation and reconcile the intent or use a recorded operation ID when exact replay is required.

## Revision

Use operation identity for retries and representation identity for edits. Test key reuse, missing conditions, concurrent writers and the final stored version.
