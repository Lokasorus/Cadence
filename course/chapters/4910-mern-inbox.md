{"id": "mern-inbox", "p": "mern", "g": "MERN full stack", "module": "Full stack integration", "title": "Build a collaborative task inbox", "level": "Advanced", "tags": ["Resolve two claims on the same inbox item", "Full stack integration"], "prerequisites": "Conditional writes, MongoDB and browser requests", "related": ["mern-conditional", "mern-atomic", "mern-server-form"], "sources": {"Atomicity and Transactions - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/core/write-operations-atomicity/", "If-Match header - HTTP | MDN": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/If-Match", "Using the Fetch API - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch", "Synchronizing with Effects – React": "https://react.dev/learn/synchronizing-with-effects"}, "date": "2027-01-01", "project": true}

## Resolve two claims on the same inbox item

Two learners see an unclaimed Grid exercise. Each presses Claim before learning that the other is interested. Disabling the button on one screen prevents two clicks on that screen. It cannot coordinate the other browser. The service must decide which claim wins and tell the losing client that its view is outdated.

This local MERN project combines a React screen, an Express API and a disposable MongoDB task collection. It models one public workshop item. Each request carries the revision the client observed. A strong entity tag identifies that representation. The server matches the task ID, revision and open state in a single update. A successful update marks it claimed and increments the revision. A failed match returns a precondition failure and leaves the data unchanged.

## Choose a recovery path

A client that loses the race should not blindly repeat the command against a newer version. Show that the task changed elsewhere and let the learner refresh. A fresh GET retrieves the authoritative label and version. When the item is claimed the UI no longer offers Claim. The diagram follows two independent views through the same conditional write.

```dot
"Browser A" -> "Open version 1" [label="GET"]
"Browser B" -> "Open version 1" [label="GET"]
"Open version 1" -> "MongoDB update" [label="match version and state"]
"MongoDB update" -> "A sees claimed" [label="first writer"]
"MongoDB update" -> "B sees conflict" [label="no match"]
"B sees conflict" -> "Claimed version 2" [label="refresh"]
```

## Worked example

Open the printed URL in two windows before choosing Claim. Both see Grid open and receive version one. Claim in the first window. Its response shows Grid claimed with revision two. In the second window submit its earlier version. The API returns 412. The second screen reports Changed elsewhere. Choose Refresh there to see the committed result. Restart the disposable server to repeat with a new open record.

## Implementation

Copy all files below into an empty folder or use a temporary copy of `course/examples/mern-inbox`. With Node.js 26.7 and npm 11.19 run `npm install`, `npm run build` and `node server.mjs` there. Open the printed loopback URL in Chrome. The report shows the initial settled state. Close the tab and stop with Ctrl+C. Remove the temporary folder when finished. The first run downloads MongoDB 8.3.16. Allow time for the local database to start. Its data is temporary.

@@project

```text
Grid open
```

## Reading the result

The request handler uses the database's returned document from the update. A separate read after the write could see an intervening change. The test uses two independent Chrome contexts with the same initial version and deliberately orders their submissions. It checks stale-client recovery. The earlier reservation test covered simultaneous database attempts.

This lab records availability only. It neither authenticates participants nor records an assignee. In a private inbox derive the assignee and allowed workspace from a verified session and include the workspace in the predicate. A lost response requires a read to reconcile the current state. A public availability bit alone cannot tell which participant made the accepted change.

## Interview questions

### Why include both revision and claimed in the predicate?

Revision ensures the decision used a current observation. The state condition prevents a second claim even if someone reads the new revision. A future release operation needs its own authorization rule.

### What if the service returns the original document?

A client could display open after a successful claim. Request the post-update value and verify both the response and a fresh read. Test the driver version's return shape.

### How would live updates improve this flow?

A server-sent event can refresh other screens sooner and reduce stale attempts. Delivery can be delayed or lost, so the write still needs the atomic precondition. Keep an explicit refresh path after uncertainty.

## Revision

Place the decision in a conditional database write. Show conflict as a recoverable state and test two views that loaded the same revision before either submitted.
