{"id": "devops-pipeline", "p": "devops", "g": "DevOps and testing", "module": "Continuous integration", "title": "Create a GitHub Actions pipeline for MERN", "level": "Advanced", "tags": ["Take one planner revision from checkout to an acceptance result", "Continuous integration"], "prerequisites": "Planner deployment, test jobs and browser checks", "related": ["devops-suite", "devops-planner", "devops-pr-checks", "devops-ci-image"], "sources": {"Test before push with GitHub Actions | Docker Docs": "https://docs.docker.com/build/ci/github-actions/test-before-push/", "Workflow syntax for GitHub Actions - GitHub Docs": "https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax", "Secure use reference - GitHub Docs": "https://docs.github.com/en/actions/reference/security/secure-use", "GitHub - actions/setup-node: Set up your GitHub Actions workflow with a specif": "https://github.com/actions/setup-node", "Store and share data with workflow artifacts - GitHub Docs": "https://docs.github.com/en/actions/how-tos/writing-workflows/choosing-what-your-workflow-does/storing-and-sharing-data-from-a-workflow", "Continuous Integration | Playwright Python": "https://playwright.dev/python/docs/ci", "Control startup and shutdown order in Compose | Docker Docs": "https://docs.docker.com/compose/how-tos/startup-order/", "GitHub - rhysd/actionlint: :octocat: Static checker for GitHub Actions workflo": "https://github.com/rhysd/actionlint"}, "date": "2027-01-01", "project": true}

## Take one planner revision from checkout to an acceptance result

A planner change passes the Vite build. Reviewers still need to know whether a learner can sign in, create a task, lose a conflicting edit safely and keep another account's notes private. Source compilation gives no evidence about a running database, the image's dependencies or a real browser. This pipeline turns those separate concerns into one reviewable result.

Use a separate disposable practice repository with the supplied files at its root. The example in Cadence is nested teaching material. It never runs as a Cadence repository workflow. Use a hosted Ubuntu runner with Docker Compose and a fresh workspace. The example relies on public synthetic credentials, runs no external release and requires no deployment secrets. Never enter personal records.

## Establish the build inputs

The source job checks out the proposed revision. It selects Node.js 26.7.0, installs from the reviewed lock file and builds the React client. The application server is checked for syntax separately because Vite compiles the client entry point. The packaged job waits for source success, checks out the same revision on another runner and builds the container from the same lock. It generates its own client output inside Docker. This second build deliberately tests the image's independent build path.

The repository layout matters. Store the recipe, compose.yaml, .dockerignore, package.json and generated package-lock.json beside index.html, main.jsx and server.mjs. Place browser.py at the root. The only workflow belongs under .github/workflows. Before the first practice commit run `npm install --package-lock-only --ignore-scripts` with npm 11.19 in the clean project. Review and include the generated lock. Do not regenerate it on each CI run.

## Gate on user behavior

The database starts on a private project network. A successful database ping opens the next gate. Express starts in container mode, serves the built client and reports ready when MongoDB answers. Compose waits for readiness before Python launches Chromium. A passing browser test must see empty fixtures, exercise the UI and verify HTTP ownership independently.

Read the lower branches of the diagram together. Failure should preserve useful diagnostic evidence while the disposable data is removed. Record service state and a bounded tail of synthetic logs. Keep the job timeout above the startup wait and browser budget. Abrupt runner termination can bypass cleanup. Hosted disposable workers limit the lifetime of leftovers.

```dot
"Review revision" -> "Locked source build"
"Locked source build" -> "Compose build" [label="needs"]
"Compose build" -> "Database ready"
"Database ready" -> "Planner ready"
"Planner ready" -> "Two accounts"
"Two accounts" -> "Review result"
"Two accounts" -> "Evidence" [label="failure"]
"Evidence" -> "Cleanup"
"Review result" -> "Cleanup"
```

## Worked example

Start with an empty volume. Mira creates Grid, Flex and Trees. Her two tabs edit revision one of Grid. The first advances the revision to two. The stale write must fail while its draft remains visible. Leon creates Linear in a second browser context. Cross-account reads and the attempted cross-account edit must fail. After Mira signs out, Leon should still read Linear. A green health endpoint alone could not establish any of these conditions.

For a local engine rehearsal use `npm ci`, `npm run build` and `docker compose -p plannerci up --build -d --wait --wait-timeout 180`. Install `python -m pip install playwright==1.66.1` and `python -m playwright install chromium`. Run `python browser.py http://127.0.0.1:18082`. Inspect `docker compose -p plannerci ps -a` and `docker compose -p plannerci logs --tail 30`. Clean up only this disposable project with `docker compose -p plannerci down -v --rmi local`.

In a separate fresh copy change the health path to /missing. The wait should fail before browser testing. Inspect the health command and application logs, restore /ready and repeat with fresh data. The local configuration checker below catches a similar error without a running engine.

## Implementation

Use a fresh copy of `course/examples/devops-pipeline` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5` and place actionlint 1.7.12 on PATH. For a hosted exercise use the shown paths at the root of a separate disposable repository with Actions enabled. The local test reads the workflow and uses static checks without contacting a runner. Also provide Compose 5.8.1, Node.js 26.7 and `python -m pip install dockerfile-parse==2.0.1`. The host check verifies the workflow and application contracts. The hosted pipeline uses its own preinstalled Docker tooling. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
build before acceptance, readiness and test URL agree
broken probe detected, cleanup declared
```

## Reading the result

The local script runs actionlint, parses the Dockerfile and resolves Compose. It checks the browser address against the actual published port. It also tests a valid configuration with a semantically incorrect probe. This is independent of the full local MongoDB process suite from the integration module. Running the workflow with Docker is necessary to establish that the final image, container network and browser work together.

A failure before the database becomes healthy suggests image acquisition, storage or database startup. A healthy database with a failing API suggests configuration or the listener. A browser ownership failure after both services are healthy is a product issue until investigated. Retrying against the same populated volume can introduce a second, misleading empty-state failure.

The workflow intentionally ends after testing. Nothing is pushed to an image registry. A delivery stage would preserve the exact tested artifact, associate it with the revision and use a separate approval and identity. If package installation fails on a clean runner, correct and review the lock or dependency availability before attempting promotion.

## Interview questions

### Why does the packaged job check out the code again?

Jobs have separate workspaces. Each needs a declared source. When promoting an existing artifact, download and verify that artifact instead of rebuilding it.

### Why use a project name containing the run attempt?

A retry needs fresh service and volume identities. If concurrent jobs share a machine, a fixed host port can still collide. Use isolated workers or dynamically allocated host ports.

### How would you turn this CI check into continuous delivery?

Preserve and sign the tested candidate through a separately authorized process, verify its digest in staging, evaluate compatibility and require release criteria before promotion. A failed recovery rehearsal should block release even when the browser journey passes.

## Revision

Check the exact source. Build from a reviewed lock. Wait for meaningful readiness. Verify both accounts, capture bounded evidence and tear down disposable data. Keep publication separate.
