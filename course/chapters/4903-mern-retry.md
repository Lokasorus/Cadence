{"id": "mern-retry", "p": "mern", "g": "MERN full stack", "module": "Full stack integration", "title": "Loading empty error and retry states", "level": "Intermediate", "tags": ["Distinguish an unavailable service from an empty workspace", "Full stack integration"], "prerequisites": "Discriminated UI states, Fetch and effect cleanup", "related": ["mern-ui-states", "mern-connect"], "sources": {"Using the Fetch API - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch", "Synchronizing with Effects – React": "https://react.dev/learn/synchronizing-with-effects", "AbortSignal - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal"}, "date": "2027-01-01", "project": true}

## Distinguish an unavailable service from an empty workspace

A new learner has zero tasks. A returning learner has ten, but the service is unavailable. Both see an empty dashboard when the client initializes an array and ignores failed reads. The new learner needs a creation prompt. The returning learner needs recovery without the false impression that data disappeared.

Use one state object with a tag identifying the current phase. A pending read should say Loading. A successful response can contain an empty array or populated data. A failure has a retry action. Only a successful response with a checked array is allowed to mean empty. A retry triggers another read of the same resource and must not accidentally create data.

## Make failure order predictable

The teaching server is a local fixture with three successive outcomes. It returns a temporary error on the first read, an empty list on the next and one row on later reads. It disables response caching so each chosen action reaches the handler. The sequence represents alternative server conditions and deliberately uses a counter for repeatability. A real read endpoint should obtain the current state of the resource.

```dot
"Mount" -> "Loading" [label="first attempt"]
"Loading" -> "Unavailable" [label="503"]
"Unavailable" -> "Empty" [label="retry gets 200"]
"Empty" -> "One lesson" [label="reload gets row"]
"One lesson" -> "One lesson" [label="later reload"]
```

## Worked example

Open a fresh server process. The first response is 503 and the UI shows Service unavailable. Choose Retry. The second response is 200 with an empty array, so the report changes to No lessons and the action becomes Reload. Choose Reload. The array contains Grid and the result shows that title. A request counter in the browser's Network panel should show three completed reads.

## Implementation

Copy all files below into an empty folder or use a temporary copy of `course/examples/mern-retry`. With Node.js 26.7 and npm 11.19 run `npm install`, `npm run build` and `node server.mjs` there. Open the printed loopback URL in Chrome. The report shows the initial settled state. Close the tab and stop with Ctrl+C. Remove the temporary folder when finished.

@@project

```text
Service unavailable
```

## Reading the result

The loading branch unmounts the retry button while the attempt runs. The effect cleanup ignores obsolete results. Refreshing the browser alone does not reset the server's fixture counter. Restart the local process to repeat the entire sequence. If the first state appears skipped, inspect the number of requests and ensure the production build is running once.

This demonstration combines transport errors and invalid payloads into one public label. In a deployed client record separate diagnostic categories. Retry transient reads with a budget. Repeatedly retrying a schema mismatch will rarely fix it. Preserve already loaded rows during a background refresh if users need to continue working.

## Interview questions

### Why inspect ok before parsing?

A 503 response can itself contain perfectly valid JSON. Successful parsing establishes syntax only. Preserve the HTTP reason and avoid treating an error object as task data.

### Should an empty success expose a retry button?

An empty result can be valid and stable. Offer a creation or filter action that fits the product, with refresh available when data can change elsewhere.

### How would you handle a slow response instead of a rejection?

Add a bounded deadline and cancel obsolete work. Give an explicit timeout message and retain a retry action. Distinguish intentional navigation cancellation from a user-visible failure.

## Revision

Model loading, failure, empty success and populated success separately. Trigger recovery explicitly, test the full sequence and keep fixture counters out of production reads.
