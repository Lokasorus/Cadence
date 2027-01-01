{"id": "mern-problem", "p": "mern", "g": "MERN full stack", "module": "Express and API design", "title": "Consistent error responses", "level": "Intermediate", "tags": ["Give clients one error format without exposing internal details", "Express and API design"], "prerequisites": "Express middleware and rejected promises", "related": ["mern-middleware", "mern-node-errors"], "sources": {"Error Handling · Express.js": "https://expressjs.com/en/guide/error-handling.html", "Upgrade to Express v5 · Express.js": "https://expressjs.com/en/guide/migrating-5.html", "IETF · RFC9457": "https://www.rfc-editor.org/rfc/rfc9457.html", "GitHub - forwardemail/supertest: 🕷 Super-agent driven library for testing nod": "https://github.com/forwardemail/supertest"}, "date": "2027-01-01", "project": true}

## Give clients one error format without exposing internal details

A missing task returns plain text, a validation failure returns a list and an unexpected database failure returns an HTML error page. A client that expects JSON now throws another exception while trying to explain the first one. Standardize the failure representation at the HTTP boundary.

Problem Details is a format for describing an HTTP API problem. The type identifies the category. A short title summarizes it. The numeric status mirrors the actual HTTP response code. An instance can identify the particular occurrence. Here a synthetic request counter creates distinct occurrence paths during this run. Clients should branch on stable identifiers and status rather than matching prose.

## Separate recognition from disclosure

A known domain error can map to a safe category. An unexpected exception should produce a generic 500 response while diagnostics remain available internally. Express 5 forwards rejections from returned asynchronous route handlers to error middleware. That middleware has four parameters, including the error first. An unmatched route is ordinary fall-through, so create a deliberate missing-resource problem before the final error handler.

```dot
"Async handler" -> "Known absence" [label="missing task"]
"Async handler" -> "Unknown error" [label="read fails"]
"Unmatched URL" -> "Known absence" [label="fallback"]
"Known absence" -> "Problem writer" [label="404"]
"Unknown error" -> "Problem writer" [label="500"]
"Problem writer" -> "Client" [label="problem JSON"]
```

## Worked example

GET /tasks/7 returns a normal task. GET /tasks/8 rejects with the recognized Missing error. GET /other enters the fallback. Both yield a 404 problem with different occurrence IDs. The fixture for GET /tasks/fail throws a synthetic storage diagnostic. The public body must contain neither that diagnostic nor a stack trace. The tests inspect the content type as well as the status.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-problem`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks.

@@project

```text
404 Not Found /problems/2
404 Not Found /problems/3
500 Internal Server Error /problems/4
```

## Reading the result

The about:blank type adds no category beyond the HTTP status, so the titles use the standard status wording. For richer validation failures define a documented type URI and a field-error extension. This exercise maps only two categories. A production error adapter must also recognize supported parser, rate-limit and authorization outcomes.

Once response headers have been sent it is too late to replace the response with a complete JSON problem. Delegate such errors to the existing stream or connection handling path. A process-local counter also repeats across restarts. Use a suitable correlation identifier across service instances.

## Interview questions

### Why place the fallback after all routes?

Registering it earlier would convert valid requests into missing-resource errors before their handlers run. Treat the fallback as the final ordinary middleware.

### Why can an async error still be missed in Express 5?

Rejection forwarding covers promises returned by the handler. Detached work or a later callback must report its own failure. Await operations that determine the response.

### How would you translate one backend timeout serving several endpoints?

Map by the endpoint's public contract and retry policy. Keep the internal cause available for investigation and avoid implying that an interrupted write definitely failed.

## Revision

Use one response adapter, distinguish expected and unexpected failures and test the public representation. Preserve diagnostics outside the response.
