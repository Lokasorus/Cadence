{"id": "devops-proxy", "p": "devops", "g": "DevOps and testing", "module": "Systems for developers", "title": "HTTP reverse proxies and TLS termination", "level": "Intermediate", "tags": ["Follow the two connections behind one HTTPS request", "Systems for developers"], "prerequisites": "HTTP status codes and TCP sockets", "related": ["devops-ports", "mern-http-server"], "sources": {"ssl — TLS/SSL wrapper for socket objects — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/ssl.html", "http.client — HTTP protocol client — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/http.client.html", "http.server — HTTP servers — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/http.server.html", "openssl-req - OpenSSL Documentation": "https://docs.openssl.org/3.5/man1/openssl-req/", "Module ngx_http_proxy_module": "https://nginx.org/en/docs/http/ngx_http_proxy_module.html"}, "date": "2027-01-01"}

## Follow the two connections behind one HTTPS request

A browser shows a valid HTTPS connection to the planner and still displays Bad Gateway. The browser has reached a front server. That server must open another connection before it can obtain a response from the application. Check the two legs separately.

A reverse proxy receives a request on behalf of an upstream service. TLS termination means the proxy presents a certificate and negotiates encrypted transport with the client. The client verifies its trust chain and requested hostname. The proxy can then inspect the HTTP path and choose a destination. An application on the same trusted loopback interface can receive ordinary HTTP in this exercise. On a shared or untrusted network give that leg its own authenticated encryption.

## Constrain the forwarding contract

The example accepts one GET path and constructs a new request to one fixed upstream. It discards caller-supplied forwarding metadata and supplies the scheme it observed. A production application should trust such metadata only from explicitly configured intermediaries. Also set deadlines, bound response sizes and handle streaming. Use a maintained proxy for a deployed service.

The drawing separates a valid upstream reply, a failure to reach that process and a route the edge refuses to forward. A green certificate check does not select among those outcomes.

```dot
"HTTPS client" -> "Proxy" [label="verified localhost"]
"Proxy" -> "404" [label="unknown path"]
"Proxy" -> "HTTP app" [label="GET /ready"]
"HTTP app" -> "200" [label="ready"]
"Proxy" -> "502" [label="connect fails"]
```

## Worked example

Start a disposable origin and a TLS listener on different ports. The first request to `/ready` returns the upstream's observed scheme, https. A request to `/other` returns 404 locally. Stop the origin while leaving the edge running. The third request still completes TLS but the proxy maps its connection error to 502.

Use OpenSSL 3.4 on PATH. A temporary self-signed certificate is trusted by one test client only. No machine trust settings change. Use this lab exclusively on loopback.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
import http.client as http
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from pathlib import Path
import ssl, tempfile, subprocess

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass
    def reply(self, code, body):
        self.send_response(code)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

class App(Handler):
    def do_GET(self):
        self.reply(200, self.headers["X-Forwarded-Proto"].encode())

class Edge(Handler):
    def do_GET(self):
        if self.path != "/ready":
            return self.reply(404, b"route")
        c = http.HTTPConnection(*origin.server_address, timeout=2)
        try:
            c.request("GET", "/ready", headers={"X-Forwarded-Proto":"https"})
            r = c.getresponse()
            code, body = r.status, r.read()
        except (OSError, http.HTTPException):
            code, body = 502, b"upstream"
        finally:
            c.close()
        self.reply(code, body)

def start(s):
    Thread(target=s.serve_forever, daemon=True).start()

def visit(path, expected):
    c = http.HTTPSConnection("localhost", edge.server_port,
                             timeout=5, context=trust)
    try:
        c.request("GET", path)
        r = c.getresponse()
        result = (r.status, r.read().decode())
        assert result == expected
        print(*result)
    finally:
        c.close()

addr = ("127.0.0.1", 0)
with tempfile.TemporaryDirectory() as d:
    cert, key = [str(Path(d)/f) for f in ("cert.pem","key.pem")]
    subprocess.run(["openssl","req","-x509","-newkey","rsa:2048",
        "-noenc","-days","1","-subj","/CN=localhost","-addext",
        "subjectAltName=DNS:localhost","-out",cert,"-keyout",key],
        check=True, capture_output=True, timeout=15)
    tls = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    tls.load_cert_chain(cert, key)
    trust = ssl.create_default_context(cafile=cert)
    with ThreadingHTTPServer(addr, Edge) as edge:
        edge.socket = tls.wrap_socket(edge.socket, server_side=True)
        start(edge)
        try:
            with ThreadingHTTPServer(addr, App) as origin:
                start(origin)
                try:
                    visit("/ready", (200,"https"))
                    visit("/other", (404,"route"))
                finally:
                    origin.shutdown()
            visit("/ready", (502,"upstream"))
        finally:
            edge.shutdown()
```

```text
200 https
404 route
502 upstream
```

## Reading the result

A peer certificate error would occur before any HTTP status. Check the hostname, trust source and validity interval. Here the 502 appears after a previously successful request on the same route. Restore the origin and verify its listener before rotating certificates. Each server closes on leaving its block and the temporary directory removes the lab certificate and key.

The teaching proxy maps all upstream transport failures to one code. An operational gateway commonly distinguishes a deadline expiry with 504. Keeping that distinction in telemetry helps separate a slow dependency from a missing listener.

## Interview questions

### Where does the browser's TLS session end?

At the edge in this design. A pass-through load balancer instead leaves decryption to the destination and has less HTTP routing information.

### Why is the scheme important?

The application may build absolute redirect URLs. If it sees only HTTP it may produce a redirect loop. Restrict which proxy can set the scheme and check the actual routing path.

### How would you diagnose intermittent 502s during rollout?

Compare upstream address, revision, connect time and readiness at each failure. If one new instance receives traffic too early, remove it from rotation and correct its readiness contract before resuming.

## Revision

Trace each transport leg. Separate certificate checks from routing and dependency health. Restore the failing layer and replay the same request.
