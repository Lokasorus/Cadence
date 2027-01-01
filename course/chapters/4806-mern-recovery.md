{"id": "mern-recovery", "p": "mern", "g": "MERN full stack", "module": "Identity and production backend", "title": "Account recovery with a test mailer", "level": "Advanced", "tags": ["Exercise recovery without sending a real email", "Identity and production backend"], "prerequisites": "Grant expiry, asynchronous operations and private data", "related": ["mern-revocation", "mern-registration"], "sources": {"Forgot Password - OWASP Cheat Sheet Series": "https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html", "Stream transport | Nodemailer": "https://nodemailer.com/transports/stream", "Crypto | Node.js v26.15.1 Documentation": "https://nodejs.org/api/crypto.html"}, "date": "2027-01-01", "project": true}

## Exercise recovery without sending a real email

A learner requests an account recovery email and then asks for another. The first message arrives last. If both links remain valid indefinitely the user cannot tell which request is current. Define a short lifetime, a replacement policy and an atomic single-use transition. Also keep the public request response independent of whether a matching account exists.

This exercise models the email and grant lifecycle using a synthetic account at a reserved invalid domain. Nodemailer's stream transport renders a message locally. It never connects to a mail provider. An in-memory test outbox holds delivery metadata only for assertions. The program never prints the message, destination or link. The final account change belongs to a separate verified workflow and is deliberately outside this mailer test.

## Separate delivery from completion

A request can be accepted before delivery succeeds. Queue the work so the public response is the same for known and unknown addresses. For the known account issue a new random value, record its digest and expiry, and invalidate the previous value. The application base URL is fixed configuration. The final operation consumes the active grant only after validating its lifetime. Opening an email or fetching a landing page should not automatically consume a grant.

```dot
"Request" -> "Generic acknowledgement" [label="all addresses"]
"Request" -> "Local worker" [label="queued"]
"Local worker" -> "Stream mailer" [label="known fixture"]
"Stream mailer" -> "Pending grant" [label="replace previous"]
"Pending grant" -> "Consumed" [label="valid confirmation"]
"Pending grant" -> "Expired" [label="deadline"]
```

## Worked example

Queue a request for an absent account and another for the fixture. Both return the same text. Running the local queue creates just one message. A second request replaces its pending grant. The worker's test receipt exposes a confirmation function inside this isolated process so the test can exercise the transition without parsing a real inbox. Check replacement, one successful use, a repeat and expiry exactly ten minutes later.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-recovery`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks.

@@project

```text
rendered locally 3 external deliveries 0
replacement, one use and expiry passed
```

## Reading the result

The stream assertion verifies that a local message was rendered. It does not prove inbox delivery, rendering in an email client or correctness of a hosted recovery page. The confirmation functions are private test fixtures. A real service must not expose them or store raw recovery values in diagnostics.

The queue is sequential and the pending record represents one account. A production design needs bounded requests, per-account storage, transactional coordination between the credential change and consumption, safe expiry, notification and a policy for existing sessions. A durable outbox can coordinate retries without producing untracked grants. Preserve the generic response even when delivery fails.

## Interview questions

### Why use a fixed application URL?

The service should own the destination in a sensitive email. Select an approved origin from deployment configuration and avoid composing it from arbitrary request metadata.

### Why test expiry with a controlled clock?

Waiting real minutes makes the suite slow and introduces timing races. A clock lets you check the exact boundary. Also test a real store's expiry policy during integration.

### What happens if two confirmations arrive together?

The single-process function checks and clears synchronously. A multi-instance service must use a conditional consume operation coordinated with the authorized account change. Test that only one transaction can commit.

## Revision

Acknowledge requests uniformly, issue time-bounded grants and make completion single-use. Test delivery locally without exposing recovery values and distinguish rendering from real delivery.
