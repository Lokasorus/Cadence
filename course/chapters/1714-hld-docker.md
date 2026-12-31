{"id": "hld-docker", "p": "system", "g": "Production", "title": "Docker", "level": "Intermediate", "tags": ["Package a service so a replacement starts the same way", "Production"], "prerequisites": "Processes, ports, files and HTTP", "related": ["hld-micro", "hld-discovery"], "sources": {"Docker · Build best practices": "https://docs.docker.com/build/building/best-practices/", "Dockerfile reference": "https://docs.docker.com/reference/dockerfile/"}, "date": "2027-01-01"}

## Package a service so a replacement starts the same way

A catalog service starts on its author's laptop because the right Python runtime, files and environment happen to be present. A replacement machine starts in another directory and has an incompatible runtime. Docker packages a filesystem and startup instructions into an image. A container is an instance of that image with runtime configuration, an isolated process environment and writable state that can disappear when the instance is replaced.

An image consists of reusable filesystem layers and metadata. A Dockerfile describes how a builder produces them. The build context supplies files that instructions can copy. A broad context can accidentally include local configuration or private files. Copy the specific application files you need, keep build inputs small and use a reviewed base image. A tag is a convenient movable name. An immutable digest identifies the exact image content for deployment.

```dot
"Developer machine" -> "Manual setup"
"Manual setup" -> "Server A starts"
"Manual setup" -> "Server B missing files"
```

## Separate build inputs from runtime state

The example exposes `GET /ready` and `GET /catalog`. Each instance reads a non-sensitive `RELEASE` environment setting and returns a small JSON response. The fixture has a fixed catalog. A real `POST /catalog/items` would validate the caller and commit `item(id,title,version)` to an external durable store before acknowledging. Keeping records only in a container's writable layer makes replacement a data loss event.

Put stable dependencies before frequently changing source in the Dockerfile so code edits reuse earlier build steps. Use multi-stage builds when compilers and other build tools can stay out of the final image. Run as an unprivileged identity and inject secrets only at runtime through an approved mechanism. Publishing a host port and declaring an image port are separate decisions.

```dot
"Reviewed files" -> "Build image"
"Build image" -> "Registry digest"
"Registry digest" -> "Instance A"
"Registry digest" -> "Instance B"
"Instance A" -> "External data"
"Instance B" -> "External data"
```

## Worked example

Suppose 20 nodes pull a 120 MB image with no cached layers. The registry serves 2.4 GB. Updating only a 4 MB application layer reduces ideal transfer to 80 MB if every other layer is cached. At 800 requests/s returning 3 KB, peak response payload is 2.4 MB/s. Four instances at 100 MB resident memory each require 400 MB before runtime overhead.

Run the Python file normally for a loopback HTTP test. For a separate Docker exercise place only this file named `hld-docker.py` and a file named `Dockerfile` in a fresh directory. Put these instructions on successive lines in Dockerfile.

1. `FROM python:3.12-slim`
2. `WORKDIR /app`
3. `COPY hld-docker.py /app/service.py`
4. `USER 10001:10001`
5. `EXPOSE 8080`
6. `CMD ["python", "-B", "service.py", "serve"]`

With Docker available, build using `docker build -t catalog-demo:1 .` and start with `docker run --rm -p 127.0.0.1:8080:8080 -e RELEASE=v1 catalog-demo:1`. Open `http://127.0.0.1:8080/catalog` locally. Stop the foreground server after the exercise. Pin an approved base digest for reproducible production releases. The automated example checks the service locally without a Docker daemon.

## Implementation

Save as `hld-docker.py` and run `python hld-docker.py` with Python 3.11 or newer.

```python
import json
import os
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from urllib.request import urlopen

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        if self.path not in {"/ready", "/catalog"}:
            self.send_error(404)
            return
        payload = {"ready": True} if self.path == "/ready" else {
            "items": ["OS", "DB"], "release": os.getenv("RELEASE", "local")}
        data = json.dumps(payload).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

if sys.argv[1:] == ["serve"]:
    with ThreadingHTTPServer(("0.0.0.0", 8080), Handler) as server:
        server.serve_forever()
else:
    with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
        thread = Thread(target=server.serve_forever)
        thread.start()
        try:
            base = f"http://127.0.0.1:{server.server_port}"
            with urlopen(base + "/ready", timeout=3) as reply:
                assert json.load(reply)["ready"]
            with urlopen(base + "/catalog", timeout=3) as reply:
                print(json.load(reply)["items"])
        finally:
            server.shutdown()
            thread.join()
```

```text
['OS', 'DB']
```

## Reading the result

The default mode selects an unused local port, checks readiness and reads the catalog. The serve mode binds the container's network interface. Serializing a response takes linear work in output bytes. The standard-library server is a teaching fixture. Production requires a hardened HTTP server, deadlines, bounded concurrency and graceful shutdown.

Observe image pull time, startup failures, resource limits and restart counts. Keep the last verified digest for rollback. A managed runtime may be simpler for a single function with no custom system dependencies.

## Interview questions

### Why can a container start and still receive no requests?

The process may listen only on its own loopback interface, the port mapping may be absent or the service may still be unready. Inspect each boundary separately.

### Why avoid copying the whole project into an image?

The context can include unrelated artifacts and sensitive local files. Broad copies also invalidate reusable build layers on unrelated changes.

### Can rolling back an image reverse a database migration?

The database lives independently. Keep schemas compatible with both releases during rollout and plan a separate data recovery procedure.

## Revision

Build a minimal reviewed image, identify releases by digest and keep durable state external. Test the process and container boundaries separately.
