{"id": "mern-trace", "p": "mern", "g": "MERN full stack", "module": "Full stack integration", "title": "Tracing requests across the stack", "level": "Advanced", "tags": ["Match one browser action to asynchronous server work", "Full stack integration"], "prerequisites": "Async functions, Express middleware and HTTP headers", "related": ["mern-middleware", "mern-node-loop"], "sources": {"Asynchronous context tracking | Node.js v26.15.1 Documentation": "https://nodejs.org/api/async_context.html", "Trace Context": "https://www.w3.org/TR/trace-context/", "Modules: CommonJS modules | Node.js v26.15.1 Documentation": "https://nodejs.org/api/modules.html"}, "date": "2027-01-01", "project": true}

## Match one browser action to asynchronous server work

Two learners refresh a dashboard at nearly the same time. The log shows two handler starts followed by two database completions. The order alone cannot tell which completion belongs to which request. A module-global variable holding the latest ID can change while the first operation is awaiting I/O. Carry a distinct request context through asynchronous work.

A correlation ID is an opaque label associated with one operation. This exercise generates it at the local API boundary and includes it in a response header. AsyncLocalStorage associates a value with a chain of asynchronous operations in Node. Work scheduled inside run can read the current store later without passing the identifier through every helper signature.

## Verify the association at both ends

The server captures a stage name and request ID before and after an asynchronous wait. It returns only the identifier and result count. The client compares the header with the identifier in the response body. It launches two concurrent reads and checks that the responses have different identifiers. This creates a direct test of isolation. A production response might expose only the header.

```dot
"Click" -> "Request A" [label="slow"]
"Click" -> "Request B" [label="fast"]
"Request A" -> "Context A" [label="await"]
"Request B" -> "Context B" [label="await"]
"Context B" -> "Check IDs" [label="B response"]
"Context A" -> "Check IDs" [label="A response"]
```

## Worked example

Choose Load tasks. The slow request waits 60 milliseconds in the fixture and the fast request waits one. Do not use arrival order to correlate them. Each service call should read its own original ID on both sides of the wait. Each reply describes two tasks. Since the calls read the same resource, the UI reports two tasks rather than adding duplicate observations into four.

## Implementation

Copy all files below into an empty folder or use a temporary copy of `course/examples/mern-trace`. With Node.js 26.7 and npm 11.19 run `npm install`, `npm run build` and `node server.mjs` there. Open the printed loopback URL in Chrome. The report shows the initial settled state. Close the tab and stop with Ctrl+C. Remove the temporary folder when finished.

@@project

```text
Ready
```

## Reading the result

The browser report is deterministic although the actual IDs are random. Inspect two responses in the Network panel to see distinct header values. If code executes outside run, getStore can return undefined. Verify that the middleware owns the full downstream invocation and creates a fresh store on every request.

The stage records exist only for the life of the request. This is local correlation rather than a distributed tracing implementation. Cross-service traces need explicit context propagation and span relationships, typically through established instrumentation and standard headers. Do not put private notes, session values or credentials into tracing fields.

## Interview questions

### Why not use a user ID as the correlation ID?

One user can issue several requests concurrently. A request-specific identifier distinguishes the operations and avoids embedding a stable personal identifier in routine traces.

### How does this differ from passing an argument?

Explicit arguments make dependencies obvious. Async context reduces plumbing through many layers but relies on correct propagation. Keep critical business inputs explicit and reserve context for cross-cutting concerns.

### Can identical IDs prove the response data is correct?

They demonstrate association only. A service could attach the right ID to the wrong rows. Test data scope and content independently, especially under concurrent requests from different users.

## Revision

Create context at the request edge, preserve it across awaited work and check concurrent isolation. Distinguish a correlation label from a complete distributed trace.
