{"id": "mern-booking", "p": "mern", "g": "MERN full stack", "module": "MERN testing and projects", "title": "Build a booking app with conflict handling", "level": "Advanced", "tags": ["Book the final workshop seat from two open browsers", "MERN testing and projects"], "prerequisites": "React, sessions, HTTP conflict handling and atomic updates", "related": ["mern-race-test", "mern-inbox", "mern-csrf"], "sources": {"Atomicity and Transactions - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/core/write-operations-atomicity/", "GitHub - Psifi-Solutions/csrf-sync: A utility package to help implement statef": "https://github.com/Psifi-Solutions/csrf-sync", "session middleware · Express.js": "https://expressjs.com/en/resources/middleware/session.html"}, "date": "2027-01-01", "project": true}

## Book the final workshop seat from two open browsers

Two learners load a page that says one place remains. A server that trusts the displayed count can confirm both submissions. An interface that treats every failure as a rejection can also mislead a learner whose successful response disappeared. The booking operation needs an authoritative capacity decision and a way to recognize an already confirmed participant.

This local MERN application assigns each browser a synthetic visitor identity in an Express session. It is a workshop simulation without a real login. The browser receives a session-bound request token and a personalized seat snapshot. MongoDB stores one bounded workshop document. The update checks remaining capacity and absence of the current visitor, then records the visitor and decrements capacity atomically.

## Make confirmation personal

If the operation matches, the response confirms the booking. If it does not match, read the current document. An existing member is already confirmed. A different visitor sees a 409 conflict. The client can also refresh to reconcile an uncertain request. A zero remaining count alone cannot tell these two people which screen to display.

```dot
"Browser A" -> "One seat" [label="GET"]
"Browser B" -> "One seat" [label="GET"]
"One seat" -> "Conditional write" [label="POST"]
"Conditional write" -> "Confirmed" [label="member recorded"]
"Conditional write" -> "Current record" [label="no match"]
"Current record" -> "Confirmed" [label="same visitor"]
"Current record" -> "No seat left" [label="different visitor"]
```

## Worked example

Open the same loopback address in two independent browser profiles. Both report one available seat. Reserve in the first. Its label changes to Confirmed. Reserve in the still-open second browser. That client receives 409 and reports No seat left. Reload the first browser. The session identifies the winner and restores Confirmed. The server returns the remaining count and the current visitor's membership, never a list of other learners.

## Implementation

Copy all files below into an empty folder or use a temporary copy of `course/examples/mern-booking`. With Node.js 26.7 and npm 11.19 run `npm install`, `npm run build` and `node server.mjs` there. Open the printed loopback URL in Chrome. The report shows the initial settled state. Close the tab and stop with Ctrl+C. Remove the temporary folder when finished. The first run downloads MongoDB 8.3.16. Allow time for the local database to start. Its data is temporary.

@@project

```text
1 seat available
```

## Reading the result

The browser test deliberately loads two views before submitting either. It verifies personalized recovery and a final zero balance. The separate barrier regression forces simultaneous stale observations at the database boundary. Repeating a POST for an existing member cannot consume another seat. Losing the session would also lose this synthetic identity, so real reservations must use a durable authenticated account.

A bounded workshop can fit in one document. At higher demand a popular slot becomes a contention point. Consider the workload before splitting reservations and inventory across collections because that change requires coordinated writes. This demonstration uses local HTTP and process memory for session storage. It sends no notifications or payments.

## Interview questions

### Why read again after a failed conditional write?

The predicate can fail because capacity is exhausted or the learner already joined. The current membership disambiguates those outcomes. If cancellation is supported, define what a concurrent cancellation means for the reply.

### Why use separate browser profiles?

Tabs in one profile normally share cookies. Two tabs would represent the same synthetic participant. Isolated contexts establish two distinct identities without using real accounts.

### How would you add confirmation emails?

Persist a pending notification with the committed reservation or in a transactional outbox. Deliver it after success and deduplicate using a stable reservation identity. An email failure should not silently return the seat.

## Revision

Coordinate capacity and membership in storage. Distinguish an existing confirmation from a competing winner and test refresh after the outcome.
