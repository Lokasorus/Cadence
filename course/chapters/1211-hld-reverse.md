{"id": "hld-reverse", "p": "system", "g": "Communication", "title": "Reverse proxies", "level": "Intermediate", "tags": ["Route a public namespace to private services", "Communication"], "prerequisites": "HTTP routing, status codes and origin services", "related": ["proxies", "hld-http", "hld-sse"], "sources": {"NGINX Reverse Proxy | F5 Documentation": "https://docs.nginx.com/nginx/admin-guide/web-server/reverse-proxy/", "Proxy servers and tunneling - HTTP | MDN": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Proxy_servers_and_tunneling", "IETF · RFC 9110": "https://www.rfc-editor.org/rfc/rfc9110.html"}, "date": "2026-12-31"}

## Route a public namespace to private services

A campus site has a catalog, a timetable and a live progress stream. Exposing every deployment address forces clients to learn the current hosts and ports. A reverse proxy presents one public origin and forwards each request to an upstream service selected by the operator. Clients address the site. The site can move services or split traffic without requiring clients to change URLs.

A reverse proxy can terminate TLS, reuse upstream connections, enforce request limits and apply route-specific response handling. These are independent decisions. Buffering a large download can free a slow upstream, while buffering a progress stream can hide every update until completion. Preserve the public method, path and response semantics whenever translating between public and upstream routes.

```dot
"Client" -> "Deployment address list"
"Deployment address list" -> {"Catalog" "Timetable" "Progress"}
```

## Treat routing as a versioned contract

Define `route(prefix,upstream,deadline,streaming)` and publish an immutable table to each proxy. A request for `GET /api/courses/7` should use the catalog service. A course-scoped event stream under `/api/courses/events` requires a more specific route. Compare whole path segments. A purely textual prefix would also match a different segment beginning with the same letters. Separate the query component before matching, and define one consistent normalization policy with the upstream.

An authorized course update uses PUT on the same resource. The catalog validates the caller and commits `course(id,revision,title)`. A proxy timeout after forwarding does not prove whether that change committed. Return a request ID for diagnosis and preserve the client's precondition or retry identity. Only trust forwarding metadata established by a configured upstream hop.

```dot
"Public origin" -> "Route snapshot"
"Route snapshot" -> "Catalog" [label="courses"]
"Route snapshot" -> "Stream" [label="events"]
"Route snapshot" -> "Timetable" [label="schedule"]
"Catalog" -> "Course database"
```

## Worked example

Assume 800 catalog reads/s at 8 KB each and 5,000 open event streams averaging 200 bytes/s each. Outbound payload averages 7.4 MB/s during this peak. A 16 KB buffer for each open stream reserves another 80 MB before connection overhead. Keep stream buffering intentional and enforce resource limits.

The code is a route selector for canonical paths already parsed by an HTTP server. It never opens an upstream connection. It chooses the longest matching segment prefix and refuses ambiguous configuration. Paths under the general API fallback still need endpoint authorization.

## Implementation

Save as `hld-reverse.py` and run `python hld-reverse.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Route:
    prefix: str
    upstream: str
    stream: bool = False

def compile_routes(routes):
    if len({r.prefix for r in routes}) != len(routes):
        raise ValueError("duplicate prefix")
    return sorted(routes, key=lambda r: len(r.prefix), reverse=True)

def choose(table, path):
    for route in table:
        if path == route.prefix or path.startswith(route.prefix + "/"):
            return route.upstream, route.stream
    return "missing", False

routes = compile_routes([
    Route("/api", "general"),
    Route("/api/courses", "catalog"),
    Route("/api/courses/events", "live", True),
    Route("/api/schedule", "calendar")
])
for path in ["/api/courses/7", "/api/courses/events", "/api/courses-extra", "/"]:
    print(path, choose(routes, path))
assert choose(routes, "/api/courses/events/7") == ("live", True)
try:
    compile_routes([routes[0], routes[0]])
except ValueError as exc:
    print(exc)
```

```text
/api/courses/7 ('catalog', False)
/api/courses/events ('live', True)
/api/courses-extra ('general', False)
/ ('missing', False)
duplicate prefix
```

## Reading the result

The live route wins despite the shorter catalog route appearing first in the input. A different segment goes to the general handler. The root has no route. In production return a controlled missing-route response. The configuration compiler sorts r prefixes in O(r log r) time and stores O(r) route records. Linear matching can compare O(r × p) characters for a path length p. Large tables benefit from a segment trie.

Roll out a validated route snapshot atomically and keep the last working table on configuration failure. Drain old streams with a reconnect window. Track proxy time, upstream time, active connections and response bytes by route. A spike in 502 or 504 responses merits checking upstream failures and timing separately from application status codes.

## Interview questions

### Where does authorization belong?

The proxy can reject unauthenticated traffic early. The owning service must still check whether the caller may access a particular record. A matching path grants no object permission.

### Why might an upstream redirect break after adding a proxy?

The service may construct a location using its internal scheme or host. Configure the public origin explicitly or translate trusted redirect locations at the boundary while preserving the intended path.

### Can a proxy retry every upstream timeout?

An upstream might finish a mutation after the proxy stops waiting. Bound retries by the original deadline and require safe semantics or a durable operation identity. Avoid multiplying retries at every layer.

## Revision

Route on an unambiguous public contract. Preserve request meaning and tune timeouts and buffering separately for ordinary responses and live streams.
