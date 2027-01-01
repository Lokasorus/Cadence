{"id": "devops-compose", "p": "devops", "g": "DevOps and testing", "module": "Docker", "title": "Compose for frontend API and database", "level": "Intermediate", "tags": ["Bring up a three-service planner in dependency order", "Docker"], "prerequisites": "Service discovery and readiness", "related": ["devops-networks", "devops-health", "devops-volumes"], "sources": {"Control startup and shutdown order in Compose | Docker Docs": "https://docs.docker.com/compose/how-tos/startup-order/", "Define services in Docker Compose | Docker Docs": "https://docs.docker.com/reference/compose-file/services/", "docker compose config | Docker Docs": "https://docs.docker.com/reference/cli/docker/compose/config/", "mongo - Official Image | Docker Hub": "https://hub.docker.com/_/mongo", "docker compose down | Docker Docs": "https://docs.docker.com/reference/cli/docker/compose/down/"}, "date": "2027-01-01", "project": true}

## Bring up a three-service planner in dependency order

The frontend displays a generic error on a cold start. The database process exists but has not started answering queries. The API's first connection fails. The browser points to a second mistake. Its JavaScript tries to fetch api by name even though the browser lives outside the project network.

Compose describes services, their configuration and relationships in one document. Use a small planner dashboard here. A web service provides an HTML view and forwards one same-origin request. An API counts a synthetic collection in MongoDB. The database supplies state on a private network. Only the web service publishes a host port. The browser sees a relative URL and the web service resolves the API name inside Compose.

## Define two gates

Start order alone only constrains when processes begin. Require a successful database ping before creating the API and require a successful API readiness request before starting the frontend. In the API, readiness itself calls MongoDB. An unavailable database after startup still requires error handling. Compose does not retroactively pause every dependent process.

In the diagram the request travels downward. At startup the health evidence needed to open each gate travels in the opposite direction. Isolate the backend network so the frontend cannot reach the database directly. Keep this unauthenticated database entirely local to an isolated, synthetic exercise.

```dot
"Browser" -> "Web 8081" [label="GET /count"]
"Web 8081" -> "API 8080" [label="front network"]
"API 8080" -> "MongoDB" [label="back network"]
"MongoDB" -> "Count 1" [label="one fixture"]
```

## Worked example

In a fresh project run `docker compose -p plannerthree up --build -d --wait`. Open `http://127.0.0.1:18081/`. The API inserts Grid under a fixed key using an upsert. The collection has one row. Restart the API with `docker compose -p plannerthree restart api` and refresh after readiness. Repeating the seed still leaves one row.

Stop just the dependency using `docker compose -p plannerthree stop db`. After the connection deadline a refresh should show Unavailable. Check `docker compose -p plannerthree ps -a` and `docker compose -p plannerthree logs api`. Restore the dependency with `docker compose -p plannerthree up -d --wait` and refresh. Clean up only this disposable exercise with `docker compose -p plannerthree down -v --rmi local`.

## Implementation

Use a fresh copy of `course/examples/devops-compose` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5`. Use Docker Compose 5.8.1 as `docker compose` or standalone `docker-compose`. Configuration checks work without a running engine. The integration exercise needs a local Linux container engine. Install Node.js 26.7 for syntax checks. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
web to api to db, two readiness gates
early start detected
```

## Reading the result

The host check validates topology and both startup gates, then replaces a health condition with a valid but insufficient start condition. It also checks JavaScript syntax. Only the engine exercise runs this three-service network. The seed's stable ID prevents duplicate tasks during a restart. In a real application seed separately from startup and lock dependencies including transitive versions.

A separate frontend gives independent release control but creates another network hop. Serving the built client from Express simplifies the next project. Health gates are still valuable in that two-service design.

## Interview questions

### Why does the browser use a relative URL?

The public origin can resolve it without Compose DNS. If the browser contacts another origin directly, that origin needs a reachable address and an explicit cross-origin policy.

### Does a healthy database guarantee a correct API response?

A ping says little about the collection, schema or permissions. Add an application-specific check and a separate end-to-end request.

### What if a dependency fails after startup?

Bound each request, return a useful unavailable state and allow recovery through the driver. If the workload cannot serve any requests, withdraw readiness until a real operation succeeds again.

## Revision

Trace the request from the browser. Select the correct network for each hop. Gate startup using meaningful checks. Exercise a later outage separately.
