{"id": "devops-health", "p": "devops", "g": "DevOps and testing", "module": "Docker", "title": "Health checks and shutdown", "level": "Intermediate", "tags": ["Stop sending work before the process exits", "Docker"], "prerequisites": "HTTP servers and process shutdown", "related": ["devops-startup", "devops-processes"], "sources": {"docker container stop | Docker Docs": "https://docs.docker.com/reference/cli/docker/container/stop/", "Dockerfile reference | Docker Docs": "https://docs.docker.com/reference/dockerfile/", "Define services in Docker Compose | Docker Docs": "https://docs.docker.com/reference/compose-file/services/", "Control startup and shutdown order in Compose | Docker Docs": "https://docs.docker.com/compose/how-tos/startup-order/"}, "date": "2027-01-01", "project": true}

## Stop sending work before the process exits

A planner API starts before its dependency warms up. The container is running, yet its first request fails. During upgrades another user loses a save because the old process exits while processing a request. Both incidents show why process lifetime and ability to accept work deserve separate signals.

A health check runs a command inside the container and interprets its exit status. A process can answer HTTP 503 normally. Fetch resolves a response for that status, so a check that treats every resolved promise as success misclassifies the service. Inspect the status and set the command's exit code deliberately. A starting grace period can tolerate initialization. After that, consecutive failures can mark the container unhealthy. Docker health state by itself does not restart a still-running process.

## Budget the shutdown

Use an exec-form command so the server process receives the stop signal directly. On SIGTERM mark the application as draining, stop admitting new requests and wait for existing work to finish. Set a deadline shorter than the engine's stop grace. A forced stop after the deadline may interrupt work. An operation that must survive interruption needs durable completion or safe retry semantics.

The diagram separates normal startup from termination. Here the service binds before warming and reports ready after two seconds. While draining it refuses new work on an existing connection and closes the listener.

```dot
"Listen" -> "Warming" [label="503"]
"Warming" -> "Ready" [label="200"]
"Ready" -> "Drain" [label="SIGTERM"]
"Drain" -> "Close" [label="finished"]
"Drain" -> "Force close" [label="5 s deadline"]
```

## Worked example

Start `docker compose -p plannerhealth up -d --wait`. The probe runs about once per second. Attempts before the two-second warmup return failure. A later successful check makes the container healthy. Inspect `docker compose -p plannerhealth ps`. For a negative run change the probe path to /missing. Waiting cannot repair a route that always returns 404.

Restore the original file and recreate with `docker compose -p plannerhealth up -d --force-recreate --wait`. Stop with `docker compose -p plannerhealth stop`. Inspect `docker compose -p plannerhealth logs api` for draining and closed. Finish with `docker compose -p plannerhealth down`.

## Implementation

Use a fresh copy of `course/examples/devops-health` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5`. Use Docker Compose 5.8.1 as `docker compose` or standalone `docker-compose`. Configuration checks work without a running engine. The integration exercise needs a local Linux container engine. The local probe test also needs Node.js 26.7. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
503 1
200 0
404 1
```

## Reading the result

The local test runs the actual probe expression against a loopback fixture with a substituted port. It establishes how the command treats HTTP responses. Signal delivery, the health timeline and engine stop behavior require the container run. The five-second application deadline leaves roughly three seconds for cleanup within an eight-second grace period. That margin is a design choice, not a measured guarantee.

If every process runs the same expensive probe once a second, the dependency may be overwhelmed during recovery. Use a cheap operation and tune intervals against the maximum acceptable detection delay.

## Interview questions

### What does a running status establish?

The main process has not exited. Query readiness separately before sending user work. A batch job may instead report success by exiting.

### Why does a failed health check still exit zero in some scripts?

A client may return normally on HTTP errors. Inspect the response and propagate failure to the process. Include a test with 503.

### How would you drain long-running writes?

Remove the instance from routing, reject new work and let active writes finish within a bounded budget. If a request outlasts the deadline, persist an operation identifier and reconcile completion before retry.

## Revision

Check HTTP semantics and exit status. Give startup a finite grace period. Drain before forced termination. Verify the application deadline fits the engine budget.
