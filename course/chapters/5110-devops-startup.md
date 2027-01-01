{"id": "devops-startup", "p": "devops", "g": "DevOps and testing", "module": "Systems for developers", "title": "Diagnose a local service startup failure", "level": "Intermediate", "tags": ["Diagnose a service that never becomes ready", "Systems for developers"], "prerequisites": "Process statuses, ports and HTTP clients", "related": ["devops-environment", "devops-ports", "devops-proxy", "mern-planner"], "sources": {"socket — Low-level networking interface — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/socket.html", "http.server — HTTP servers — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/http.server.html", "http.client — HTTP protocol client — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/http.client.html", "logging — Logging facility for Python — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/logging.html"}, "date": "2027-01-01"}

## Diagnose a service that never becomes ready

A planner deployment reports an unhealthy service. The operator restarts it repeatedly. On one machine the process exits before accepting a request. On another the process answers every health check with HTTP 503. A restart policy that treats those observations alike hides the cause and can amplify an outage.

Break startup into observable gates. A configuration check rejects impossible values. Binding reserves the socket. Listening allows the server to accept a request. A liveness path answers whether the process can handle basic work. A readiness path checks whether the service can perform its promised operations. Keep these questions separate so an unavailable dependency need not cause every caller to restart.

## Work from evidence

Use a minimal dependency protocol for this lab. The planner sends no user data and requires an exact PONG line from a disposable TCP server. The real planner uses a MongoDB ping. This substitute demonstrates the same diagnostic boundary while allowing controlled failures without a database installation.

Trace the branches below. A bind exception occurs before there is an HTTP response from the new process. A 503 means the HTTP server answered. An unexpected response from the dependency can cause that 503 even when the port is open. Probe the required operation with a deadline.

```dot
"Start" -> "Bind"
"Bind" -> "Exit" [label="in use"]
"Bind" -> "Live 200" [label="free port"]
"Live 200" -> "Check PONG"
"Check PONG" -> "Ready 503" [label="wrong reply"]
"Check PONG" -> "Ready 200" [label="valid reply"]
```

## Worked example

Reserve a random port with a listening socket. Attempt to start the HTTP server at exactly that address. Record the address conflict and leave the existing listener alone. Start our server on another OS-assigned port. The first live request succeeds. The dependency initially returns WAIT, so readiness reports 503. Set the dependency to its healthy state and repeat. Readiness changes to 200 without replacing the application process.

The lab has four resources to clean up. The reserved socket closes before the second attempt. A context manager stops and joins each server thread, closes its socket and ensures client connections close even after failed assertions.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
from contextlib import contextmanager
from http.client import HTTPConnection
from http.server import HTTPServer, BaseHTTPRequestHandler
from socketserver import TCPServer, BaseRequestHandler
from threading import Thread, Event
import socket, errno

good = Event()
class Dependency(BaseRequestHandler):
    def handle(self):
        self.request.sendall(b"PONG\n" if good.is_set() else b"WAIT\n")

class Status(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass
    def do_GET(self):
        status = 404
        if self.path == "/live":
            status = 200
        elif self.path == "/ready":
            status = 503
            try:
                with socket.create_connection(db.server_address, 2) as s:
                    with s.makefile("rb") as f:
                        if f.readline(16) == b"PONG\n":
                            status = 200
            except OSError:
                pass
        self.send_response(status)
        self.end_headers()

class LocalHTTP(HTTPServer):
    allow_reuse_address = False

@contextmanager
def serve(server):
    with server:
        thread = Thread(target=server.serve_forever)
        thread.start()
        try:
            yield server
        finally:
            server.shutdown()
            thread.join()

def verify(path, expected):
    c = HTTPConnection(*app.server_address, timeout=4)
    try:
        c.request("GET", path)
        actual = c.getresponse().status
        assert actual == expected
        print(path, actual)
    finally:
        c.close()

local = ("127.0.0.1", 0)
with socket.socket() as taken:
    taken.bind(local)
    taken.listen()
    try:
        with LocalHTTP(taken.getsockname(), Status):
            raise AssertionError("expected collision")
    except OSError as exc:
        assert exc.errno == errno.EADDRINUSE or getattr(exc,"winerror",0) == 10048
        print("bind in use")

with serve(TCPServer(local, Dependency)) as db:
    with serve(LocalHTTP(local, Status)) as app:
        verify("/live", 200)
        verify("/ready", 503)
        good.set()
        verify("/ready", 200)
        verify("/unknown", 404)
```

```text
bind in use
/live 200
/ready 503
/ready 200
/unknown 404
```

## Reading the result

The event changes the dependency response safely between requests. There is no sleep guessing when startup will finish. If the last readiness request still failed, inspect the target address, response bytes and operation deadline. A 404 points to the configured probe path. Changing the startup grace period cannot repair an incorrect route.

Use a bounded retry schedule with delays for a dependency genuinely warming up. Persistent configuration errors need operator intervention. An expensive probe on every request can consume scarce database connections. Consider a short-lived readiness sample and explicitly budget how stale it may become.

## Interview questions

### Can another service answer a mistaken health probe?

Yes. Verify the intended port and a service-specific response. A bare 200 from the existing listener could mask the new process failing to bind.

### Should a database outage fail liveness?

A responsive process may recover when the database returns. Fail readiness for operations that require it. A process stuck indefinitely may require a separate liveness intervention.

### How would you decide whether to roll back?

Compare the previous and candidate revisions against the same dependency. If only the candidate fails after a configuration or protocol change, halt promotion and restore the compatible revision. A shared dependency outage needs recovery at that boundary.

## Revision

Locate the first failed gate. Separate port ownership, process health and dependency readiness. Verify recovery using the original failing operation.
