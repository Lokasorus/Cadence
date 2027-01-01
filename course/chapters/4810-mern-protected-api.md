{"id": "mern-protected-api", "p": "mern", "g": "MERN full stack", "module": "Identity and production backend", "title": "Build a protected workspace API", "level": "Advanced", "tags": ["Prove that two learners cannot read or edit each other's notes", "Identity and production backend"], "prerequisites": "Argon2 verification, session cookies, CSRF and owner checks", "related": ["mern-sessions", "mern-csrf", "mern-authorization"], "sources": {"session middleware · Express.js": "https://expressjs.com/en/resources/middleware/session.html", "GitHub - Psifi-Solutions/csrf-sync: A utility package to help implement statef": "https://github.com/Psifi-Solutions/csrf-sync", "Authorization - OWASP Cheat Sheet Series": "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html", "GitHub - ranisalt/node-argon2: Node.js bindings for Argon2 hashing algorithm ·": "https://github.com/ranisalt/node-argon2"}, "date": "2027-01-01", "project": true}

## Prove that two learners cannot read or edit each other's notes

The planner has a sign-in form, a notes endpoint and a database lookup. Each passes a separate unit test. The application can still fail its most important promise if the endpoint reads a note by ID without checking the session owner. Test the entire path with two independent synthetic learners and verify stored data after a rejected change.

This laboratory connects an Express session, a synchronizer token, an Argon2id verifier and a private note repository. The repository is a small server-side map. The account name is established during sign-in. Subsequent note handlers take the caller from the session. No note request supplies its own acting account. Both learners are valid members of the application and each owns one note.

## Follow a request through the controls

The bootstrap endpoint creates a CSRF token in the guest session. Sign-in verifies that request and the submitted credentials. Regenerating the session ends the guest state, so the client loads a fresh token for later writes. A note request needs an authenticated subject. A state-changing request also needs valid CSRF proof. Then the ownership check loads the permitted note before the handler reads or updates its content.

```dot
"Bootstrap" -> "Sign in" [label="guest proof"]
"Sign in" -> "Session" [label="regenerate"]
"Session" -> "Note lookup" [label="current subject"]
"Note lookup" -> "404" [label="other owner"]
"Note lookup" -> "Read" [label="same owner"]
"Note lookup" -> "Edit" [label="owner and proof"]
"Session" -> "Sign out" [label="destroy"]
```

## Worked example

Create two cookie-aware clients and sign them in as A and B. A reads note 1. B reads note 2. Both attempts to read the other note receive 404. A validly authenticated write by B to note 1 must still fail. The same client's edit to its own note succeeds. A's original note remains Grid. After A signs out, its next read returns 401 while B remains signed in.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-protected-api`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks.

@@project

```text
private reads isolated, unrelated edit denied
signed-out A 401, active B 200
```

## Reading the result

Await bootstrap before constructing the login request. In this client, constructing the request first can capture an empty cookie jar even if the header expression awaits a token later. That ordering produced a 403 during testing. The two browser agents make separate cookie jars explicit. Using one shared agent for both names would instead switch the same browser's account. The test also distinguishes rejecting an unproven write from rejecting an unauthorized object. The final profile separation demonstrates that signing out one learner leaves the other's state intact.

These are local HTTP integration checks with ephemeral credentials and an in-memory session store. A deployment requires HTTPS and Secure cookies, a shared expiring store, protected configuration, rate controls and normalized error responses. The map check and write here run without intervening asynchronous work. A database implementation should bind owner, object and revision in the final write predicate itself.

## Interview questions

### Why obtain a new token after sign-in?

The application created a new session. Its request proof must belong to that new state. Reusing the previous session's proof can reject the first legitimate edit.

### Why test an unrelated edit with a valid CSRF proof?

The two controls answer different questions. A valid request from a signed-in client still needs permission on the specific object. An invalid proof could stop the request before ownership was tested.

### How would you test a workspace with shared notes?

Extend the fixture with owner, editor, viewer and nonmember cases. Test each operation and verify stored values after every denial. Change one membership during the test to confirm current policy takes effect.

## Revision

Bind the subject to a verified session, validate mutation intent and scope each object operation. Test two independent clients, stored results and logout isolation.
