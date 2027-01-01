{"id": "mern-api-tests", "p": "mern", "g": "MERN full stack", "module": "MERN testing and projects", "title": "API tests with Supertest", "level": "Intermediate", "tags": ["Verify a write through the next HTTP read", "MERN testing and projects"], "prerequisites": "Express, JSON and request validation", "related": ["mern-resources", "mern-schemas"], "sources": {"GitHub - forwardemail/supertest: 🕷 Super-agent driven library for testing nod": "https://github.com/forwardemail/supertest", "5.x API Reference · Express.js 5.x": "https://expressjs.com/en/5x/api.html", "IETF · RFC9110": "https://www.rfc-editor.org/rfc/rfc9110.html"}, "date": "2027-01-01", "project": true}

## Verify a write through the next HTTP read

A creation endpoint responds 201 with the submitted object. A page refresh immediately loses it. An assertion on the first response proves the route can construct a JSON object but says nothing about persistence. An API integration test should follow the externally advertised location, read the stored result and check that invalid requests cannot change it.

Supertest accepts an Express app and sends requests through its middleware and route handlers. Returning a new application from a factory gives every test a fresh map. Tests need no shared process-level port or pre-existing records. This example deliberately uses volatile storage. It verifies the HTTP and service interaction. Database behavior belongs to a separate test.

## Turn a response into an assertion chain

Check media type, status and shape first. Treat Location as a client-visible link and use it as the next input. Verify a conflict by repeating an ID. Confirm a malformed submission returns an error and a subsequent GET still returns the untouched title. Finally build a second application and prove that it starts empty.

```dot
"POST 7" -> "201" [label="created"]
"201" -> "GET Location" [label="follow"]
"GET Location" -> "Grid" [label="stored title"]
"POST 7 again" -> "409" [label="conflict"]
"409" -> "Grid" [label="verify unchanged"]
```

## Worked example

The fixture accepts a positive decimal string ID and nonblank title. POST ID 7 with padded Grid. The response normalizes it to Grid. The next POST offers a conflicting title for ID 7 and gets 409. A blank task with ID 8 gets 422. GET /tasks/8 remains missing, while GET /tasks/7 still returns Grid. A new app cannot see the first app's records.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-api-tests`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks.

@@project

```text
created /tasks/7 conflict preserved Grid, fresh app empty
```

## Reading the result

Remove the map insertion and the first creation still returns the expected representation. The Location read fails, pinpointing the missing side effect. Move the map outside the factory and the last assertion fails instead. These controlled failures test the strength of the assertions themselves.

The test validates status codes and a stable public shape while ignoring incidental headers such as response dates. It cannot demonstrate database durability, reverse proxy behavior or cookie policy in an actual browser. Keep those as separate integration boundaries and choose the smallest test that exposes each risk.

## Interview questions

### Why await every request?

Assertions execute as part of completing the asynchronous test request. Leaving a promise unobserved can let a test finish before failures are reported. Parallelize only independent operations.

### Why perform a read after an expected conflict?

A handler might write data and then send an error. Verifying the original public record catches that mutation. A status assertion alone would miss it.

### What changes for generated IDs?

Read the assigned ID from the response, validate its format and ensure it agrees with Location. Avoid predicting database sequence numbers or assuming the test always runs first.

## Revision

Build a fresh application, follow returned locations and verify state after both success and failure. Keep transport checks and database guarantees distinct.
