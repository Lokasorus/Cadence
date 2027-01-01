{"id": "devops-suite", "p": "devops", "g": "DevOps and testing", "module": "Integration testing", "title": "Build a repeatable integration suite", "level": "Advanced", "tags": ["Prove that the planner recovers without losing a task", "Integration testing"], "prerequisites": "MongoDB, Express, Playwright and process lifecycle", "related": ["mern-planner", "devops-testcontainers", "devops-browser-ci", "devops-migration-tests"], "sources": {"MongoMemoryServer | mongodb-memory-server": "https://typegoose.github.io/mongodb-memory-server/docs/api/classes/mongo-memory-server/", "Databases and Collections - Node.js Driver - MongoDB Docs": "https://www.mongodb.com/docs/drivers/node/current/databases-collections/", "Continuous Integration | Playwright Python": "https://playwright.dev/python/docs/ci", "Isolation | Playwright Python": "https://playwright.dev/python/docs/browser-contexts", "session middleware · Express.js": "https://expressjs.com/en/resources/middleware/session.html"}, "date": "2027-01-01", "project": true}

## Prove that the planner recovers without losing a task

A release candidate can pass every isolated function test and still fail to restore work after a database interruption. A browser test can create tasks but miss a migration affecting existing rows. A connectivity probe can succeed against an empty database. This release check combines those risks into one controlled experiment with identifiable failure points.

Start the real planner on loopback with a fresh disposable MongoDB process. Build the actual React client with Vite. The server variant exports its test handles to a local Node module, replaces the dynamic address log with a stable marker and leaves shutdown to the runner. There is no HTTP route that controls the database. Never point an outage exercise at a shared service. The runner rejects container mode and the wrapper selects the local process explicitly.

## Give each phase an invariant

First create a synthetic historical task that lacks a revision. The migration updates only rows missing that field. Run it twice and require one modification followed by zero. Inspect the stored value and remove that fixture before starting the browser checks. An unrelated test must not consume a previous phase's data by accident.

Then request the protected list without a session. Verify rejection before the authenticated journey. The browser test uses separate contexts for Mira and Leon, two edit snapshots for Mira and a fresh database. It checks validation, successful creation, title sorting, pagination, a stale revision and privacy. Read the resulting Grid record directly from MongoDB so a change only in client memory cannot fool the test.

## Interrupt a real dependency

Follow the two branches in the diagram after the database stops. Liveness stays available while readiness reports 503. Keep the temporary storage during this interruption. Restart on the original port so the existing driver can reconnect. Wait for a successful database-backed health check within a bounded budget. Compare the complete stored record with the one captured before the interruption.

This is a local process drill. It exercises the real database driver, HTTP server and browser. Replica failover, container startup, a permanently lost disk and production authentication have different failure modes.

```dot
"Old row" -> "Migrate twice" [label="1 then 0"]
"Migrate twice" -> "Browser suite" [label="clean accounts"]
"Browser suite" -> "Read saved Grid"
"Read saved Grid" -> "Stop MongoDB"
"Stop MongoDB" -> "Live 200"
"Stop MongoDB" -> "Ready 503"
"Ready 503" -> "Restart same data"
"Restart same data" -> "Compare Grid"
```

## Worked example

A clean run begins with zero tasks. The historical seed contributes one row. Removing it after the migration returns the count to zero. The browser creates Grid, Flex and Trees as Mira and Linear as Leon. A successful edit advances Grid to revision two. The conflicting edit must leave the total at four and the note at Mira updated.

Stop the database with cleanup disabled for this intermediate step only. The server must still respond on /live. A failed ping on /ready must produce 503. After restarting the database the original Grid ID, revision and note should reappear together. The test removes the four synthetic records and closes the service before returning success.

Use a fresh folder with Node.js 26.7, npm 11.19 and Python 3.12. Install `npm install`, `python -m pip install playwright==1.66.1` and `python -m playwright install chromium`. The browser respects CHROME_BIN when supplied. The first run may download MongoDB 8.3.16. Allow the download to complete before timing repeated runs. Use only the supplied public test accounts.

## Implementation

Use a fresh copy of `course/examples/devops-suite` or save all listed files with their relative paths in an empty directory. The entry point builds the client and launches suite.mjs. It invokes browser.py as a child so the API remains responsive during Playwright actions. The recorded lines omit build and download progress. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
planner listening
migration 1 then 0, anonymous list rejected
planner isolation, editing, search, pages, conflict and logout passed
database stopped, live 200 ready 503
recovered revision 2, four tasks removed
```

## Reading the result

The asynchronous child call matters. A synchronous browser invocation would block the same Node event loop that must answer the browser. An apparent login timeout could then be entirely a test harness problem. If the build succeeds but the browser stage fails, run the fresh application journey separately and inspect the failing action and API status.

A successful readiness response after restart proves the dependency can answer. The comparison by original ID rules out reconnecting to an empty replacement. A failed reconnect suggests inspecting the selected port, data directory and driver selection deadline. The polling loop checks its budget between bounded requests, so the last request can extend elapsed time beyond twenty seconds.

The suite uses an isolated database it created itself. The unrestricted final deletion would be inappropriate with shared data. The default final stop disposes of the temporary process and storage, including after an assertion failure. Repeat from a fresh workspace to expose any undeclared dependence on an earlier run.

## Interview questions

### Why remove the migration fixture before the browser starts?

The browser has a declared empty-state precondition. A separate fixture prevents accidental coupling. If testing a returning learner, keep an explicit seeded account and verify its expected initial view.

### Why exercise the browser and then query the database?

Browser assertions verify what the user sees. Direct inspection verifies the persisted revision and gives a stable comparison across the outage. External black-box acceptance tests could use a fresh authenticated read instead.

### What would still block a deployment after this passes?

An incompatible production migration, missing container dependency, unsupported database topology or failed access review could still block it. Run the same user contract on the packaged release and verify recovery in a disposable deployment before promotion.

## Revision

Seed real historical state. Run migration twice. Verify accounts and storage. Stop only an owned dependency. Check liveness, readiness and data after recovery. Always close the test resources.
