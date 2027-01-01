{"id": "mern-resources", "p": "mern", "g": "MERN full stack", "module": "Express and API design", "title": "Resources methods and status codes", "level": "Intermediate", "tags": ["Give each task a stable HTTP address", "Express and API design"], "prerequisites": "HTTP requests, JSON and Node servers", "related": ["mern-http-server", "mern-typed-client"], "sources": {"HTTP request methods - HTTP | MDN": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods", "IETF · RFC9110": "https://www.rfc-editor.org/rfc/rfc9110.html", "5.x API Reference · Express.js 5.x": "https://expressjs.com/en/5x/api.html", "GitHub - forwardemail/supertest: 🕷 Super-agent driven library for testing nod": "https://github.com/forwardemail/supertest"}, "date": "2027-01-01", "project": true}

## Give each task a stable HTTP address

A planner exposes one endpoint called save. A mobile client cannot tell whether submitting a task creates a second copy, replaces an existing record or merely acknowledges receipt. When a response is lost the ambiguity becomes practical. Start with the things clients need to identify and choose methods whose semantics describe the operation.

A resource is an identifiable target of an HTTP request. A representation is the data sent to describe it, such as a JSON task. The collection /tasks can be empty and still exist. A member like /tasks/1 may be absent. GET retrieves a representation without intending a state change. POST to this collection creates a new member with a server-assigned ID. DELETE removes the identified member.

## Make the response carry the next step

On creation return 201 with a Location header pointing to the new resource and a body describing it. A successful deletion here returns 204 with no body. Subsequent requests for that member receive 404. Repeating a delete may produce a different response while the resulting server state is unchanged. That distinction is essential to understanding idempotence.

```dot
"POST tasks" -> "Collection" [label="validate title"]
"Collection" -> "201 and Location" [label="allocate id 1"]
"201 and Location" -> "GET member" [label="follow URI"]
"GET member" -> "200 task" [label="exists"]
"DELETE member" -> "204" [label="remove"]
"DELETE member" -> "404" [label="already absent"]
```

## Worked example

First GET /tasks returns an empty array. POST a JSON object with title Grid. The response assigns string ID 1 and Location /tasks/1. A client follows the returned location and receives the same representation. The first deletion removes it. The second sees no member. A whitespace-only title fails validation and must not create a hidden record. Supertest sends each request through the actual Express application using temporary local HTTP listeners.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-resources`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks.

@@project

```text
201 /tasks/1 {"id":"1","title":"Grid"}
delete 204 remaining 0
```

## Reading the result

The route method and path jointly select a handler. A missing title receives 422 because this exercise accepts the JSON syntax but rejects its meaning. A malformed JSON request fails earlier in the parser. A real API should normalize those failures into a documented response contract.

The map supports fast member lookups but listing all tasks constructs a full array. The counter resets on process restart. Durable identifiers and pagination belong in the persistent service. This isolated example focuses on HTTP behavior and makes no claim of persistent storage.

## Interview questions

### Why not return 404 for an empty list?

The collection exists and contains zero members. A successful empty array lets the caller distinguish a new workspace from a wrong URL. A missing parent workspace could instead justify 404.

### Can a client retry this POST freely?

Each accepted call allocates another ID. Supply an idempotency mechanism or a client-selected target with appropriate preconditions before automatically retrying ambiguous creation.

### When would 202 fit better than 201?

A long import may be accepted for processing before any tasks exist. Return a status resource for progress and define how the client discovers completion or failure.

## Revision

Name collections and members, choose methods deliberately and test status, representation, location and final state together.
