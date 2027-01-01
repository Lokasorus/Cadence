{"id": "devops-planner", "p": "devops", "g": "DevOps and testing", "module": "Docker", "title": "Package the MERN planner with Docker", "level": "Advanced", "tags": ["Package the planner and rehearse a database outage", "Docker"], "prerequisites": "MERN planner, Dockerfile stages, Compose and Playwright", "related": ["mern-planner", "devops-compose", "devops-health", "devops-stages"], "sources": {"Control startup and shutdown order in Compose | Docker Docs": "https://docs.docker.com/compose/how-tos/startup-order/", "Define services in Docker Compose | Docker Docs": "https://docs.docker.com/reference/compose-file/services/", "Multi-stage builds | Docker Docs": "https://docs.docker.com/build/building/multi-stage/", "mongo - Official Image | Docker Hub": "https://hub.docker.com/_/mongo", "node - Official Image | Docker Hub": "https://hub.docker.com/_/node", "npm-ci | npm Docs": "https://docs.npmjs.com/cli/v11/commands/npm-ci/", "docker compose down | Docker Docs": "https://docs.docker.com/reference/cli/docker/compose/down/"}, "date": "2027-01-01", "project": true}

## Package the planner and rehearse a database outage

Mira can save tasks on the development server. The first packaged version loses her workspace every time a new API image starts. The cause is a local development convenience. In its default mode the server starts a temporary MongoDB. Moving this process into a container does not make the database persistent. Select the planner's container mode, declare a separate database service and put its data on a named volume.

This is a disposable local release exercise. Use only the public lab accounts Mira and Leon and the passphrase `local-study-demo`. Never publish the lab or enter personal data. The database is unauthenticated on the project network and has no published port. Use a trusted, isolated local engine. Production would need authenticated storage, externally managed configuration, TLS, shared sessions and independent operational review.

## Inventory the release

At the project root package.json declares the client and API dependencies. Generate package-lock.json from a clean directory before building. The builder installs that lock, compiles index.html and main.jsx with Vite and prunes development packages. The runtime receives the built dist directory, production dependencies, server.mjs and package.json. The file .dockerignore limits the context. Neither Python check belongs inside the runtime.

Compose passes `PLANNER_CONTAINER=1` to Express. That selection changes both the listener and database endpoint. The browser reaches a single origin at the loopback mapping. Express serves the frontend and handles /api requests. The driver resolves db on the project network. In-memory sessions expire on replacement while the tasks in plannerdata survive. A learner must sign in again to see them.

## Define a release test

Read the diagram from the top. A successful ping makes the application eligible for the test. The browser test then performs real sign-in, creation, conflicting edits, filtering and cross-account isolation. A readiness check alone cannot establish any of those product guarantees. Keep failure observations separate from the normal release test.

```dot
"npm lock" -> "Vite build"
"Vite build" -> "Express image" [label="dist and modules"]
"Express image" -> "Planner 8080"
"Browser 18082" -> "Planner 8080" [label="same origin"]
"Planner 8080" -> "db 27017" [label="owner scoped"]
"db 27017" -> "plannerdata"
```

## Worked example

Choose a fresh project named plannerrelease with unused port 18082. Use Node.js 26.7 and npm 11.19. At the root run `npm install --package-lock-only --ignore-scripts`. Preserve and review the resulting lock for repeated builds. Run `docker compose -p plannerrelease config -q` and `docker compose -p plannerrelease up --build -d --wait`. Inspect `docker compose -p plannerrelease ps`. The database and planner should both become healthy.

Install `python -m pip install playwright==1.66.1` and `python -m playwright install chromium`. On this fresh instance run `python browser.py http://127.0.0.1:18082`. The test adds three tasks for Mira and one for Leon. Mira's Grid advances from revision one to two. A stale write should leave the saved text unchanged. The test needs empty accounts, so avoid manually entering records first.

## Break and restore the dependency

Run `docker compose -p plannerrelease stop db`. Request `http://127.0.0.1:18082/live` and `http://127.0.0.1:18082/ready`. Expect 200 and, after server selection fails, 503 respectively. Inspect `docker compose -p plannerrelease logs --tail 30 planner db`. Check the health state after repeated failures. Avoid interpreting an earlier passing probe as current evidence.

Recover with `docker compose -p plannerrelease up -d --wait`. Confirm readiness and run `docker compose -p plannerrelease up -d --force-recreate --no-deps --wait planner`. Sign in again as Mira. Search Grid and verify Mira updated. The volume should outlive the application replacement. Use `docker compose -p plannerrelease down` to keep data or, only for this disposable test project after review, `docker compose -p plannerrelease down -v --rmi local` to remove the lab data and locally built image.

## Implementation

Use a fresh copy of `course/examples/devops-planner` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5`. Use Docker Compose 5.8.1 as `docker compose` or standalone `docker-compose`. Configuration checks work without a running engine. The integration exercise needs a local Linux container engine. Also install `python -m pip install dockerfile-parse==2.0.1`. The printed result covers local configuration and source contracts. Run the separate deployment steps above on a Docker host. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
two stages, local planner, private database, readiness gate
temporary database mode rejected
```

## Reading the result

The negative case changes only the mode. Compose accepts that value because it is a string. The project contract rejects it because the planner would launch a temporary database and choose a dynamic loopback port. A container could appear running while the published route and persistence promise both fail. Correct the variable, recreate the application and verify the known record before writing more data.

The host test parses the build recipe, resolves Compose, checks the server contract and compiles the browser script. These checks do not build an image. The engine exercise also verifies native dependencies, volume access and network startup. If native installation fails, compare target architecture and base image support before changing versions. Keep a known working image and test database compatibility before rollback.

The single-process session store and immediate shutdown of open connections constrain this demonstration. Scale-out requires session sharing or a different identity design. Graceful shutdown needs a bounded drain before closing active connections. The named volume improves local durability but does not protect against a lost host.

## Interview questions

### Why serve the React build from Express?

It gives the browser a single origin and avoids a second public route. Independent frontend deployments may justify an additional edge service and explicit forwarding rules.

### A replacement asks Mira to sign in again. Is her task lost?

Session state and task state have separate lifetimes. Sign back in and query the known task. If it is absent, check the mode, database name, volume and owner before restoring anything.

### What should block promotion after a successful build?

Failed readiness, a broken user journey, an isolation failure or an unsuccessful recovery test should stop promotion. Retain the previous artifact. A database change also needs a compatibility check because reverting the application may otherwise fail.

## Revision

Pin build inputs. Validate the selected database and listener. Verify both users on a fresh deployment. Break the dependency, restore it and check a known record after replacement.
