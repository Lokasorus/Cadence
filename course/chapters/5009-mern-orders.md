{"id": "mern-orders", "p": "mern", "g": "MERN full stack", "module": "MERN testing and projects", "title": "Build an inventory and orders app", "level": "Advanced", "tags": ["Create an order only when stock can be reserved", "MERN testing and projects"], "prerequisites": "MongoDB transactions, React events and idempotent writes", "related": ["mern-transactions", "mern-conditional"], "sources": {"Transactions - Node.js Driver - MongoDB Docs": "https://www.mongodb.com/docs/drivers/node/current/crud/transactions/", "Transactions - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/core/transactions/", "Unique Indexes and Duplicate Values - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/core/index-unique/"}, "date": "2027-01-01", "project": true}

## Create an order only when stock can be reserved

A student club sells three printed revision guides. An order requests two. A second order for two cannot be fulfilled. Writing an order before checking inventory can create an unfulfillable promise. Reducing stock first without coordinating the order record can make stock disappear after an insert failure.

This MERN exercise uses separate inventory and orders collections. A MongoDB transaction updates both. One product and one fixed quantity keep the decision explicit. Each intentional order receives a browser-generated operation ID. Repeating the same operation after an uncertain response must find the earlier order instead of reducing stock twice. The server owns the SKU and quantity for this exercise.

## Coordinate inventory and replay

The transaction first checks for an existing order with the supplied ID. It then conditionally decrements stock only if at least two units remain. It inserts the order under the unique operation ID and commits. A failed availability check aborts without inserting. The UI keeps a pending ID for uncertain outcomes and creates a fresh ID only after a definitive answer. Refresh reads the service state separately.

```dot
"Order two" -> "Known ID" [label="look up operation"]
"Known ID" -> "Return existing" [label="replay"]
"Known ID" -> "Check inventory" [label="new"]
"Check inventory" -> "409" [label="less than two"]
"Check inventory" -> "Write order" [label="reserve two"]
"Write order" -> "Commit" [label="both records"]
```

## Worked example

At startup the UI shows three units and zero orders. Choose Order two. The first transaction reserves two guides and records one order. The updated screen shows one left and one order. Choose Order two again. A new operation ID represents a second purchase. The stock condition fails and the UI explains Insufficient stock. Refresh confirms that both quantities remain unchanged. Starting a fresh server resets the fixture.

## Implementation

Copy all files below into an empty folder or use a temporary copy of `course/examples/mern-orders`. With Node.js 26.7 and npm 11.19 run `npm install`, `npm run build` and `node server.mjs` there. Open the printed loopback URL in Chrome. The report shows the initial settled state. Close the tab and stop with Ctrl+C. Remove the temporary folder when finished. The first run downloads MongoDB 8.3.16. Allow time for the local database to start. Its data is temporary.

@@project

```text
3 left, 0 orders
```

## Reading the result

The browser test checks the successful reservation, failed second request and authoritative refresh. Both writes pass the same session. The summary reads are separate and occur after each completed request in the test. A live dashboard requiring a consistent view during concurrent changes should read a snapshot or maintain a single coordinated summary.

A one-member replica set allows the real transaction to run without a hosted database. The public fixture has no billing or account layer. In a real store bind replay identity to the user and canonical request, persist pending operation IDs across browser restarts and separately manage external payment state.

## Interview questions

### Why use a new ID on the second intentional click?

A new purchase is a distinct operation. Reusing the original ID would replay its acceptance. Only retries of an uncertain submission should retain the earlier identity.

### Why keep the stock predicate in the transaction?

Atomic grouping prevents partial commits but does not enforce the inventory rule. The condition explicitly refuses a deduction larger than the remaining balance.

### What happens if the order insert fails?

The transaction aborts its inventory change too. Test that behavior with a controlled injected failure in addition to this insufficient-stock path. Avoid external side effects in a callback the driver may retry.

## Revision

Treat stock and order creation as one commitment. Give each purchase a stable replay identity and verify both collections after failure.
