{"id": "mern-sse", "p": "mern", "g": "MERN full stack", "module": "Full stack integration", "title": "Live updates with server sent events", "level": "Advanced", "tags": ["Push a revision change to an already open planner", "Full stack integration"], "prerequisites": "React effect cleanup, HTTP response streams and JSON", "related": ["mern-effects", "mern-streams", "mern-connect"], "sources": {"Using server-sent events - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events", "EventSource - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/EventSource", "5.x API Reference · Express.js 5.x": "https://expressjs.com/en/5x/api.html"}, "date": "2027-01-01", "project": true}

## Push a revision change to an already open planner

A learner keeps a dashboard open while a second tab publishes a revision. A periodic fetch can discover changes eventually but sends requests even when nothing changes. Server-sent events keep an HTTP response open so a server can send a sequence of text events to the browser. The browser uses EventSource to receive these updates. A separate POST carries the command in the opposite direction.

The response media type is text/event-stream. Each event consists of fields on separate lines and ends with a blank line. The data field here contains JSON. An id identifies the revision. The initial write sends a full snapshot immediately, avoiding a gap between a separate initial read and subscribing. Each later write also carries the current absolute value.

## Prefer a recoverable snapshot

This dashboard needs the latest revision number. It does not need every intermediate increment. A reconnect receives the current snapshot. Applying the maximum of the current and incoming number handles a repeated or older message within this monotonically increasing process lifetime. The server removes the response from its subscriber set on close. The React cleanup closes its own EventSource when the component unmounts.

```dot
"Browser" -> "Open stream" [label="GET events"]
"Open stream" -> "Revision 0" [label="snapshot"]
"Publish POST" -> "Server counter" [label="increment"]
"Server counter" -> "Revision 1" [label="send data"]
"Reload" -> "Revision 1" [label="new snapshot"]
```

## Worked example

The browser opens the stream and receives revision zero. Choose Publish once. The POST returns 204 and the existing stream receives revision one. The display changes because of the event, independently of the POST response body. Reload the browser. The old connection closes and a new one obtains revision one from the still-running server.

## Implementation

Copy all files below into an empty folder or use a temporary copy of `course/examples/mern-sse`. With Node.js 26.7 and npm 11.19 run `npm install`, `npm run build` and `node server.mjs` there. Open the printed loopback URL in Chrome. The report shows the initial settled state. Close the tab and stop with Ctrl+C. Remove the temporary folder when finished.

@@project

```text
Revision 0
```

## Reading the result

Inspect the event stream in the Network panel. Without the final blank line the browser may keep buffering an event. An intermediary can introduce additional buffering. Use appropriate timeout and heartbeat policies for real deployments. The example has one public counter on a single process and assumes infrequent events and fast local readers.

Each publication visits every listener. Slow clients need a backpressure policy, such as retaining just the newest snapshot while waiting for drain. Persist the revision or add an epoch when counters may restart. For private workspaces authenticate subscribers and route only authorized events.

## Interview questions

### Why use absolute revisions instead of adding one per event?

An update delivered twice would overcount. Absolute snapshots are repeatable. A detailed event history needs durable IDs, retention and replay rules instead.

### Why can a successful POST fail to update the screen?

The stream may be disconnected or buffering, or a malformed message could fail decoding. Inspect the stream separately before retrying the command.

### When would a WebSocket be a better fit?

A highly interactive protocol requiring frequent independent client messages may benefit from a bidirectional connection. A low-frequency dashboard can keep commands as ordinary HTTP requests.

## Revision

Frame events correctly, send an initial state, close both ends and distinguish an acknowledged command from delivery of the resulting state.
