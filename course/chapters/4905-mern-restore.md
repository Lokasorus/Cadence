{"id": "mern-restore", "p": "mern", "g": "MERN full stack", "module": "Full stack integration", "title": "Session restoration and logout", "level": "Advanced", "tags": ["Restore identity on reload without guessing from local storage", "Full stack integration"], "prerequisites": "Cookies, CSRF and application startup", "related": ["mern-protected-api", "mern-connect"], "sources": {"session middleware · Express.js": "https://expressjs.com/en/resources/middleware/session.html", "GitHub - Psifi-Solutions/csrf-sync: A utility package to help implement statef": "https://github.com/Psifi-Solutions/csrf-sync", "Session Management - OWASP Cheat Sheet Series": "https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html", "Synchronizing with Effects – React": "https://react.dev/learn/synchronizing-with-effects"}, "date": "2027-01-01", "project": true}

## Restore identity on reload without guessing from local storage

A signed-in learner refreshes the page and briefly sees the guest screen. Another implementation caches the learner name permanently and shows private navigation even after the server session ends. A browser reload resets React state. The server session can outlive it. Begin with an explicit unknown identity while asking the server for the current state.

The lab uses a controlled demo session for one synthetic learner. A Start demo button deliberately substitutes for the credential verification covered earlier. The server supplies the identity rather than accepting a user ID from the form. Every page load requests a profile and a session-bound write token. The session cookie is HTTP-only, so JavaScript never needs to read its value.

## Make sign-out a server transition

Logout destroys the session and clears the corresponding cookie. After either transition, fetch a fresh profile and token. The service marks profile responses no-store because they contain session-specific information. Disable additional actions while the state is unknown. A network failure is a separate state that offers a fresh read rather than assuming the learner is anonymous.

```dot
"Page load" -> "Checking" [label="GET session"]
"Checking" -> "Guest" [label="no user"]
"Guest" -> "New session" [label="start demo"]
"New session" -> "Signed in" [label="fresh profile"]
"Signed in" -> "Checking" [label="reload"]
"Signed in" -> "Guest" [label="destroy and reload profile"]
```

## Worked example

Open the lab in a new browser context. The profile contains no learner. Start the demo and observe Signed in as A. Reload the page while the process is running. React starts from unknown again, but the browser still provides the session cookie. The service returns A. Sign out and reload once more. Both the immediate profile and the reload must report Signed out.

## Implementation

Copy all files below into an empty folder or use a temporary copy of `course/examples/mern-restore`. With Node.js 26.7 and npm 11.19 run `npm install`, `npm run build` and `node server.mjs` there. Open the printed loopback URL in Chrome. The report shows the initial settled state. Close the tab and stop with Ctrl+C. Remove the temporary folder when finished.

@@project

```text
Signed out
```

## Reading the result

The test runs through a real Chrome cookie jar and local HTTP. Restarting the server clears its memory store. A deployment needs proper sign-in, HTTPS-only cookies, expiration, stable secrets and a shared store. Remove the demonstration endpoint entirely when introducing real identities.

A profile check adds a startup round trip. A server-rendered initial profile can reduce this delay where available, but still needs careful cache isolation. Clear private query data during sign-out so another learner cannot see the previous workspace while a fresh identity loads.

## Interview questions

### Why not store the returned name in local storage and trust it?

A cached name cannot establish current authorization. The server is authoritative for access. A non-sensitive hint can improve presentation only after its privacy implications are understood.

### What happens when logout fails mid-request?

The server may or may not have processed it. Suppress private content locally and reconcile with a new profile check. Provide a retry if the session remains active.

### How would another tab learn about logout?

It can receive a same-origin notification and clear its private state, then verify the server session again. Protected API endpoints must still enforce the session independently of tab messages.

## Revision

Start with unknown identity, ask the server, refresh session-bound data after changes and verify both reload paths. Separate recovery from a confirmed anonymous state.
