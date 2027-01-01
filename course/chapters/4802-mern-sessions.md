{"id": "mern-sessions", "p": "mern", "g": "MERN full stack", "module": "Identity and production backend", "title": "Sign in and session lifecycle", "level": "Intermediate", "tags": ["Keep sign-in state between requests and end it on logout", "Identity and production backend"], "prerequisites": "Registration, HTTP cookies and asynchronous middleware", "related": ["mern-registration", "mern-middleware"], "sources": {"Session Management - OWASP Cheat Sheet Series": "https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html", "session middleware · Express.js": "https://expressjs.com/en/resources/middleware/session.html", "Authentication - OWASP Cheat Sheet Series": "https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html"}, "date": "2027-01-01", "project": true}

## Keep sign-in state between requests and end it on logout

The planner accepts a sign-in form and returns success. A following GET /me still looks anonymous. HTTP requests do not automatically remember the result of a previous credential check. A server-side session associates a browser with a small record across requests.

The session middleware issues a cookie containing a signed identifier. Application data such as the learner ID lives in the server-side store. A later request carrying the cookie lets the middleware locate the record. Verify the supplied credentials before assigning an authenticated identity, regenerate the session on a change of privilege and finish saving it before acknowledging sign-in. On logout destroy the server record and clear the matching browser cookie.

## Make transitions observable

The fixture creates a random password and its verifier in memory. A Supertest agent retains cookies across its own requests. A second new client has an independent cookie jar. This allows the exercise to check a normal lifecycle without inspecting cookie values. The diagram tracks the authenticated record, which stores only a learner identifier.

```dot
"Anonymous" -> "Verify" [label="sign in"]
"Verify" -> "New session" [label="regenerate"]
"New session" -> "GET me" [label="saved learner id"]
"GET me" -> "Signed in" [label="200"]
"Signed in" -> "Anonymous" [label="destroy and clear"]
```

## Worked example

Before login the browser receives 401. The seeded learner signs in and receives an empty 204 response. The next profile request returns learner A. An independent client still receives 401. After logout the original browser also receives 401. The test exercises the server and a cookie-aware HTTP client on a local loopback connection.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-sessions`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks.

@@project

```text
profile before 401, signed in 200, separate client 401, after 401
```

## Reading the result

A new request helper for every line would lose the synthetic browser's cookie jar and fail the signed-in check. Saving before the response also avoids a race with a reader that immediately asks for the profile. The empty sign-in case is rejected as malformed input before verification.

The default memory store, generated process secret and HTTP-compatible cookie serve only this local test. Use a suitable shared store with expiration, stable managed signing configuration, HTTPS-only cookies and CSRF protection in a deployed browser service. Server expiration must match the intended session policy. A client cookie lifetime alone does not enforce every server rule.

## Interview questions

### Why avoid storing the password in the session?

The server already established identity. Retaining the password introduces unnecessary exposure. Store a minimal identifier and load current permissions where needed.

### What happens after a process restart here?

The map and generated configuration disappear. Users need to sign in again. A multi-instance deployment needs compatible signing configuration and shared session state.

### Why destroy the record as well as clearing the cookie?

One action removes the server's authenticated state and the other clears the browser's reference. An explicit sign-out contract should cover both and define recovery if the store is unavailable.

## Revision

Verify before granting identity. Regenerate and persist the session, test an independent client and verify sign-out through the next protected request.
