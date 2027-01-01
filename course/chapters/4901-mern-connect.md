{"id": "mern-connect", "p": "mern", "g": "MERN full stack", "module": "Full stack integration", "title": "Connect React to Express", "level": "Intermediate", "tags": ["Follow a lesson selection from React to Express and back", "Full stack integration"], "prerequisites": "React effects, JSON and HTTP routing", "related": ["mern-effects", "mern-resources"], "sources": {"Serving static files in Express · Express.js": "https://expressjs.com/en/starter/static-files.html", "Using the Fetch API - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch", "Synchronizing with Effects – React": "https://react.dev/learn/synchronizing-with-effects", "Routing · Express.js": "https://expressjs.com/en/guide/routing.html"}, "date": "2027-01-01", "project": true}

## Follow a lesson selection from React to Express and back

A learner opens the planner and selects the next lesson. The React component changes its selected ID. The content still says Grid because changing a client variable alone cannot retrieve a new server record. We need a contract for the resource, a request that follows the selection and a way to ignore an obsolete response.

Use one origin for the lab. Vite builds the browser assets into dist. Express serves those files and the API on one loopback port. A URL beginning with a slash resolves at the current origin, so the browser does not need a compiled server port. The JavaScript running in the page and the JavaScript handling requests execute in separate environments. The shared values cross an HTTP boundary as JSON.

## Couple the result to its request

The current ID is React state. An effect starts a read after a committed change. Record which ID produced the answer to keep the preceding title out of the new view. Abort obsolete requests during cleanup. The server validates the route parameter before looking up the record. The diagram traces ID 2 from selection to the committed paragraph.

```dot
"Next button" -> "React state" [label="id 2"]
"React state" -> "GET lesson 2" [label="effect"]
"GET lesson 2" -> "Express" [label="same origin"]
"Express" -> "JSON" [label="200 SQL"]
"JSON" -> "React view" [label="matching id"]
```

## Worked example

Opening the printed address downloads index.html and the built JavaScript. The first GET /api/lessons/1 returns Grid. Click Next and inspect the Network panel. The second request returns an object with numeric ID 2 and title SQL. The following ID is absent. A 404 becomes No lesson. Restart resets the selection to 1 and fetches Grid again.

## Implementation

Copy all files below into an empty folder or use a temporary copy of `course/examples/mern-connect`. With Node.js 26.7 and npm 11.19 run `npm install`, `npm run build` and `node server.mjs` there. Open the printed loopback URL in Chrome. The report shows the initial settled state. Close the tab and stop with Ctrl+C. Remove the temporary folder when finished.

@@project

```text
1 Grid
```

## Reading the result

If the browser receives the application's HTML instead of JSON, check the request URL and whether a broad fallback route ran before the API. Opening a file directly from disk skips Express completely. Use the printed address after building. The lab uses a tiny read-only map and separate requests for clarity.

One round trip per selection is straightforward but can repeat reads when navigating back. A query cache can reuse earlier results if freshness requirements allow it. For larger lists, a summary endpoint can provide adjacent titles while deferring full lesson bodies until needed.

## Interview questions

### Why does the client not import the server's map?

The page and server have separate runtimes. Bundling a copy would freeze a different snapshot and could expose server-only data. Request the public representation instead.

### Does abort guarantee the server stopped?

It stops the client's interest and can cancel cooperating work. A handler may already have completed. Guard the UI commit and design server-side writes independently.

### How would you diagnose a blank second page?

Inspect the selected ID, the actual URL, response status and decoded body in that order. If all match, inspect the effect dependency and the condition that permits committing the result.

## Revision

Serve the built page and API from a known origin. Trace the chosen ID across the request, validate the representation and reject obsolete commits.
