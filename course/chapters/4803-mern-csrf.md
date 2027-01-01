{"id": "mern-csrf", "p": "mern", "g": "MERN full stack", "module": "Identity and production backend", "title": "Secure browser cookies and CSRF protection", "level": "Advanced", "tags": ["Protect a cookie-backed planner write", "Identity and production backend"], "prerequisites": "Session cookies and same-origin browser requests", "related": ["mern-sessions", "mern-origins"], "sources": {"Set-Cookie header - HTTP | MDN": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie", "Cross-Site Request Forgery Prevention - OWASP Cheat Sheet Series": "https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html", "GitHub - Psifi-Solutions/csrf-sync: A utility package to help implement statef": "https://github.com/Psifi-Solutions/csrf-sync", "session middleware · Express.js": "https://expressjs.com/en/resources/middleware/session.html"}, "date": "2027-01-01", "project": true}

## Protect a cookie-backed planner write

A browser may attach a session cookie to a request automatically. A service therefore needs a way to recognize that a state-changing operation came through the intended application flow. Cross-site request forgery protection addresses this distinction for cookie-authenticated services. Session authentication identifies the account. A separate check protects how the change was initiated.

A Secure cookie is restricted to secure transport under browser rules. HttpOnly prevents ordinary page JavaScript from reading that cookie. SameSite constrains when browsers attach it in cross-site situations. Scope it to the intended host and path. These attributes work alongside a request-level defense. This lab uses a synchronizer token managed by a maintained middleware package. The server associates it with a session and the application sends it back in a designated request header on writes.

## Trace two different checks

Read-only requests should not mutate application data. A bootstrap GET returns a token to the same application's client. A write passes through session middleware and then the CSRF middleware before reaching the note counter. A separate test checks that the production cookie configuration emits the intended flags under a simulated secure transport. The primary local HTTP agent uses a loopback-only test configuration.

```dot
"Bootstrap GET" -> "Session store" [label="create token"]
"Session store" -> "Client" [label="return token"]
"Client" -> "Write middleware" [label="session and header"]
"Write middleware" -> "403" [label="missing proof"]
"Write middleware" -> "Update note count" [label="validated"]
```

## Worked example

Begin with zero writes. Obtain the token from the local bootstrap endpoint. A form submission without the required header returns 403 and the counter stays zero. The application-style submission uses the documented header and increments the counter exactly once. The last assertion inspects only cookie attribute names. The test never prints session or token values.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-csrf`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks.

@@project

```text
missing header 403, valid submission 200, writes 1
secure cookie configuration checked
```

## Reading the result

The proxy header is supplied by a local test to exercise server configuration. It does not establish TLS or emulate browser enforcement. Trust only the actual proxy path in a deployment and ensure the trusted edge owns forwarding headers. Use a real HTTPS browser journey to verify cookie behavior. The fixture omits user login to isolate the CSRF check and is not a complete authorization system.

If a form stops working after sign-in, check whether session regeneration changed the associated token. Refresh the application bootstrap after identity transitions. Keep tokens out of URLs and logs. Separately enforce authenticated ownership for each write.

## Interview questions

### Does HttpOnly eliminate the need for a CSRF defense?

It limits script access to the cookie. Automatic cookie attachment is a different behavior. Use a documented CSRF strategy and appropriate SameSite settings for cookie-backed mutations.

### Why keep a bootstrap response out of shared caches?

The token belongs to a particular session. Reusing that response for a different session breaks the binding. Use no-store and avoid logging the payload.

### What remains untested by Supertest?

It exercises server logic and cookie headers. Browser policy, real cross-site navigation, TLS termination and proxy configuration need separate integration checks. Keep those claims distinct when reviewing release readiness.

## Revision

Define cookie scope, validate mutation intent and check resource permissions separately. Verify server headers locally and reserve browser enforcement claims for a real deployment test.
