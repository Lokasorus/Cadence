{"id": "mern-planner", "p": "mern", "g": "MERN full stack", "module": "MERN testing and projects", "title": "Ship a local study planner from UI to database", "level": "Advanced", "tags": ["Ship a private study planner from browser to database", "MERN testing and projects"], "prerequisites": "React forms, Express sessions, MongoDB and Playwright", "related": ["mern-protected-api", "mern-notes-repository", "mern-booking", "mern-journey"], "sources": {"session middleware · Express.js": "https://expressjs.com/en/resources/middleware/session.html", "GitHub - Psifi-Solutions/csrf-sync: A utility package to help implement statef": "https://github.com/Psifi-Solutions/csrf-sync", "Atomicity and Transactions - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/core/write-operations-atomicity/", "Compound Indexes - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/core/indexes/index-types/index-compound/", "Installation | Playwright Python": "https://playwright.dev/python/docs/intro", "Sharing State Between Components – React": "https://react.dev/learn/sharing-state-between-components", "GitHub - ranisalt/node-argon2: Node.js bindings for Argon2 hashing algorithm ·": "https://github.com/ranisalt/node-argon2"}, "date": "2027-01-01", "project": true}

## Ship a private study planner from browser to database

A learner needs a personal task list with private revision notes. They leave a lesson open in two tabs, edit it on the first and later submit an older draft from the second. A useful planner must keep the first edit, preserve the second draft for comparison and keep both out of a different learner's account. This project follows those requirements all the way from a React form to the predicate of a MongoDB write.

Run it as an isolated local exercise. Use only the two public demonstration accounts Mira and Leon. Their lab passphrase is `local-study-demo`. This is intentionally published fixture data. Never enter real credentials or real private notes. The default process starts its own temporary database. A restart discards it. The container switch exists for the later local Compose exercise and stays unset here.

## Follow the application boundaries

The build places the React client in dist. Express serves it and the API on the same loopback origin. The page requests a session profile before choosing the login screen or workspace. The server verifies the demo identity with Argon2id, regenerates its session and issues a new synchronizer token. Creation and edits require both the cookie-backed identity and the write token. The authenticated owner comes only from the server session.

A task has a title, a private note, an owner and a revision starting at one. The API returns a public projection to the authorized learner. Its list operation scopes by owner before ordering. Search uses a literal, case-insensitive substring over normalized titles. Sort by title or newest generated ID, with an ID tie-breaker for equal titles. A page holds two results. A third matching document means the client can offer Next.

## Plan for another writer

A PUT includes the revision captured when editing started. The database matches the ID, owner and revision in the same write. A successful edit increments the revision. On a miss, look for the record only in the current owner's scope. A visible record with a newer revision yields 409. An absent or unrelated record yields 404. The browser keeps the failed draft and offers a refresh so the learner can compare changes. This design prevents an unnoticed last-writer overwrite.

```dot
"React editor" -> "Express" [label="draft and revision"]
"Express" -> "Session and proof" [label="verify"]
"Session and proof" -> "Validate fields"
"Validate fields" -> "MongoDB" [label="id, owner, revision"]
"MongoDB" -> "Updated" [label="one match"]
"MongoDB" -> "Conflict" [label="visible newer row"]
"MongoDB" -> "Unavailable" [label="outside scope"]
```

## Worked example

Sign in as Mira. A fresh workspace reports No matching tasks. Create Grid with the private note Read chapter seven, then add Flex and Trees. The server assigns an ID to each. In title order Flex and Grid occupy page one and Trees occupies page two. Newest instead shows Trees and Flex first. Search for GRID and only Grid remains. Clear the search to restore the complete list.

Load Grid for editing in two tabs of Mira's browser. Both drafts hold revision one. Change the note in the first and submit. That document now has revision two. Submit the other draft and observe the conflict while the typed text remains. Sign in as Leon in a separate browser context. Leon starts with an empty workspace and cannot fetch Mira's ID. The supplied browser test automates these cases on a clean server and also checks the reverse direction.

For a direct view of the contract, a successful POST to `/api/tasks` with `{"title":"Grid","note":"Read chapter seven"}` returns 201 and a JSON object containing the generated id, title, note and revision 1. The subsequent query `/api/tasks?q=grid&order=title&page=1` returns a rows array and a boolean more. Observe these responses in the local Network panel without copying session values.

## Implementation

Copy all files below into an empty folder or use a temporary copy of `course/examples/mern-planner`. With Node.js 26.7 and npm 11.19 run `npm install`, `npm run build` and `node server.mjs` there. Open the printed loopback URL in Chrome. The report shows the initial settled state. Close the tab and stop with Ctrl+C. Remove the temporary folder when finished. To run the included test with a fresh server, install `python -m pip install playwright==1.66.1` and `python -m playwright install chromium` using Python 3.12. In another terminal run `python check.py URL` with the printed address in place of URL. The test can also use a Chrome executable specified by CHROME_BIN. The first run downloads MongoDB 8.3.16. Allow time for the local database to start. Its data is temporary.

@@project

```text
Sign in to your workspace
```

## Reading the result

The standalone check expects a fresh database. The screen initially reports Sign in to your workspace. The test uses two isolated contexts and two tabs within the first one. The tabs share Mira's session but take independent edit snapshots. Different browser contexts give Mira and Leon distinct cookies. An unrelated note ID cannot be read or updated, and a rejected edit does not erase the first writer's content. Signing out Mira leaves Leon's session active.

## Diagnose and extend the local project

The `/live` endpoint establishes that the process can answer. `/ready` also checks database connectivity. If the browser cannot connect, inspect server startup and the printed port. If static assets are missing, build the client from the same directory. For a failed write inspect status and the active session before retrying. A lost response after creation is ambiguous. Add a durable operation ID before offering automatic POST retries.

The title index supports the owner and title order. A general substring predicate can still examine many keys. Offset pagination is simple for two-item pages but shifts when other writers insert earlier rows. Use a cursor for deeper pages and choose a snapshot policy if an export must be stable. Sorting by ObjectId approximates insertion order here. A business chronology should use an explicit timestamp plus a tie-breaker.

This teaching app runs over local HTTP. It uses an in-memory session store, public demo identities and a disposable database. Before a real release replace those with appropriate authentication, secure transport, a shared session store, rate limits, managed configuration, monitoring and backups. Do not publish this lab or enter private data.

## Interview questions

### Where is a user's permission enforced?

The server reads the verified session before constructing the repository. The repository binds the owner on lists, reads and updates. A valid session for a different owner cannot satisfy that predicate. Shared workspaces would require a current membership check too.

### Why return a conflict instead of automatically resending the latest revision?

The newer value may contain meaningful edits. Refresh lets the learner compare stored content with the retained draft. A merge workflow must capture a fresh base and preserve both authors' changes deliberately.

### Which tests would be most valuable before a real release?

Exercise a durable database across process restarts, an interrupted response after a committed write, session expiry, signed-out tabs and concurrent updates under a realistic deployment. Check browser accessibility, rollback and actual restore procedures independently of the successful local build.

## Revision

Trace the complete path from form to authorized conditional write. Treat public projection, identity, pagination and conflict handling as separate contracts. Verify both visible behavior and stored isolation using independent clients.
