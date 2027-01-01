{"id": "mern-middleware", "p": "mern", "g": "MERN full stack", "module": "Express and API design", "title": "Routes and middleware order", "level": "Intermediate", "tags": ["Trace why a summary route returns a missing task", "Express and API design"], "prerequisites": "Express handlers and callbacks", "related": ["mern-resources", "mern-callbacks"], "sources": {"Using middleware · Express.js": "https://expressjs.com/en/guide/using-middleware.html", "Writing middleware for use in Express apps · Express.js": "https://expressjs.com/en/guide/writing-middleware.html", "Routing · Express.js": "https://expressjs.com/en/guide/routing.html", "5.x API Reference · Express.js 5.x": "https://expressjs.com/en/5x/api.html"}, "date": "2027-01-01", "project": true}

## Trace why a summary route returns a missing task

A team adds GET /tasks/summary after GET /tasks/:id. The new route appears correct but requests return a 404 mentioning the task ID summary. Express checks matching layers in registration order. The dynamic segment can accept the literal word summary, and a handler that ends the response gives later handlers no opportunity to repair the mistake.

Middleware is a function that participates in the request pipeline. It may inspect a request, attach request-scoped information, send a response or explicitly transfer control using next. A router groups related layers under a mount path. Within a router mounted at /tasks, the path /summary describes the remaining segment. Place the specific route before the more general parameter match.

## Trace one request at a time

The lab creates a trace array in res.locals for each request. Middleware appends its own name before continuing. The selected handler returns the trace for inspection. In a real application such diagnostics usually belong in structured logs. A global trace would mix unrelated requests, especially when handlers await external operations.

```dot
"Request" -> "App middleware" [label="start trace"]
"App middleware" -> "Tasks router" [label="prefix matches"]
"Tasks router" -> "Summary" [label="literal first"]
"Tasks router" -> "Member" [label="parameter next"]
"App middleware" -> "Fallback" [label="other prefix"]
```

## Worked example

GET /tasks/summary enters the app, the router and the summary handler. GET /tasks/7 shares the first two stages but selects the member. ID 8 reaches the member and fails there. GET /other never enters the router and reaches the final fallback. Compare the two 404 responses to locate the decision that produced each one.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-middleware`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks.

@@project

```text
/tasks/summary 200 app/router/summary
/tasks/7 200 app/router/member
/tasks/8 404 app/router/member
/other 404 app/fallback
```

## Reading the result

Move the member handler before the summary handler. The first assertion fails because the dynamic route consumes summary. Restore the literal route first. Another common failure is middleware that neither ends the response nor calls next. The client then waits until a timeout. Instrument entry and exit to locate the last stage reached.

Ordering expresses policy as well as matching. A body parser must run before handlers that inspect parsed JSON. A terminal fallback belongs after intended routes. Avoid calling next after sending a response unless a deliberately designed downstream stage can safely handle an already finished response.

## Interview questions

### Does calling next end the current function?

It passes control to another layer and execution may return to subsequent statements. Use return next when a branch must stop executing. Never rely on next to skip later local writes.

### Why use request-scoped storage?

Concurrent requests share the process. A trace on res.locals belongs to one response. For context that must flow through many asynchronous functions consider an explicit context parameter.

### How would you prevent future route collisions?

Reserve literal names and test them alongside representative IDs. If identifiers may equal those words, give the two resources disjoint path shapes such as a separate reports collection.

## Revision

Read routes in registration order. Trace mount prefixes and terminal decisions. Ensure every middleware branch either completes the request or transfers control.
