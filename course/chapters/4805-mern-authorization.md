{"id": "mern-authorization", "p": "mern", "g": "MERN full stack", "module": "Identity and production backend", "title": "Role and object authorization", "level": "Advanced", "tags": ["Check both the role and the note's workspace", "Identity and production backend"], "prerequisites": "Session identity, middleware and workspace ownership", "related": ["mern-sessions", "mern-notes-repository"], "sources": {"Authorization - OWASP Cheat Sheet Series": "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html", "REST Security - OWASP Cheat Sheet Series": "https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html", "5.x API Reference · Express.js 5.x": "https://expressjs.com/en/5x/api.html"}, "date": "2027-01-01", "project": true}

## Check both the role and the note's workspace

A learner can edit notes in one course and read notes in another. A single boolean called editor on the user's account loses the workspace relationship. A route that checks only whether the caller is signed in also fails to establish whether this particular note belongs to an allowed workspace.

Authentication establishes the caller. Authorization decides whether that caller may perform a particular operation on a particular resource now. Represent the decision as a subject, action and object. Find the object within its workspace, obtain the subject's membership there and check the allowed action. Refuse operations for which no rule grants access. Keep the check on the server even if the UI hides the corresponding control.

## Define the public outcomes

This application returns 401 when its identity adapter supplies no learner. A missing object or unavailable workspace receives the same 404 response. A member who can read a note but lacks edit permission receives 403 for an edit. These choices let a known member distinguish read-only access without exposing a list of unrelated workspaces.

```dot
"Request" -> "Identity" [label="server context"]
"Identity" -> "401" [label="absent"]
"Identity" -> "Workspace membership" [label="present"]
"Workspace membership" -> "404" [label="no visible note"]
"Workspace membership" -> "403" [label="reader wants edit"]
"Workspace membership" -> "Write" [label="editor in scope"]
```

## Worked example

Mira edits workspace blue and reads green. Blue contains note 7, green contains 8, and a separate red workspace contains 9. Mira can read 8 but cannot change it. She can replace note 7. A request for note 9 and a mismatched blue path for note 8 both return 404. Confirm that only the allowed record changed. The lab injects the subject when constructing the server, isolating authorization from login.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-authorization`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks.

@@project

```text
editor 204, reader 403, unrelated 404, anonymous 401
```

## Reading the result

The server-side fixture assigns the identity before requests arrive. A deployed route should obtain it through verified authentication middleware. A body parameter is never the source of the acting subject. The test verifies the stored values because an error status alone would not prove that a write had no side effects.

The example keeps lookup and update synchronous. A shared database should include the authorized workspace and appropriate version conditions in the write predicate and consider membership changes during the operation. Apply the same policy to lists, exports and background workers that act on a learner's behalf.

## Interview questions

### Why distinguish role from ownership?

A role may be limited to one workspace. A record ID identifies an object without granting access. The policy needs both the caller's current relationship and the resource's scope.

### Why might a service choose 404 instead of 403?

It may intentionally avoid confirming an unrelated object's existence. Keep the externally visible policy consistent and record a sanitized internal reason where authorized.

### How would you test a membership downgrade?

Change the fixture's stored role from editor to reader between requests. Confirm the next write is denied and data remains unchanged. If permissions are cached, include the documented invalidation interval in the test.

## Revision

Bind identity on the server. Decide per action and object, deny unrecognized combinations and assert stored state after refusals. Exercise different workspaces for the same learner.
