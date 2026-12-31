{"id": "hld-http", "p": "system", "g": "Communication", "title": "HTTP and HTTPS", "level": "Intermediate", "tags": ["Make a course catalog cheaper to refresh without serving a private response", "Communication"], "prerequisites": "HTTP requests, TLS and caches", "related": ["http", "tls", "hld-client"], "sources": {"IETF · RFC 9110": "https://www.rfc-editor.org/rfc/rfc9110.html", "IETF · RFC9111": "https://www.rfc-editor.org/rfc/rfc9111.html", "IETF · RFC 8446": "https://www.rfc-editor.org/rfc/rfc8446.html"}, "date": "2026-12-31"}

## Make a course catalog cheaper to refresh without serving a private response

A student opens a public course description ten times in an hour. The phone pays for the same 80 KB representation each time. Immediately below the description it displays the student's private enrollment status. The two resources have different owners, freshness requirements and reuse policies. Combining them into one cacheable response can expose personal data. Making the combined page uncacheable wastes bandwidth.

HTTP defines request methods, response status, headers and representation semantics. HTTPS protects HTTP communication in transit using TLS. A client verifies the server identity for the intended host and the encrypted connection protects messages between its endpoints. An intermediary terminating TLS can see the HTTP contents. Authorization, cache separation and protection on the next network hop remain application and infrastructure responsibilities.

## Split representations by policy

`GET /courses/7` returns a public description and an entity tag identifying that representation. `GET /me/enrollments/7` checks identity, reads `enrollment(student,course,state)` and sends a private response with no-store. An authorized editor updates `course(id,revision,description)` in a transaction. The revision must change whenever the selected representation changes. For language or encoding variants ensure both the cache key and validator reflect the actual variant.

```dot
"Phone" -> "Combined page"
"Combined page" -> {"Public catalog" "Personal status"}
```

A fresh cached public response can be served without contacting the origin. Once stale, the cache can send If-None-Match with its saved tag. If the selected representation still matches, a 304 response saves the body transfer. The recipient reuses the stored body and updates relevant metadata. It still pays for a round trip. A 304 cannot reconstruct a discarded representation.

```dot
"Phone over HTTPS" -> "Edge"
"Edge" -> "Public cache"
"Public cache" -> "Catalog origin" [label="validate"]
"Edge" -> "Enrollment service" [label="private"]
"Enrollment service" -> "Owner check"
```

## Worked example

At peak 500 validations/s, a full 80 KB response for every request would consume 40 MB/s. If 95% return 304, just 25 bodies/s travel from origin, about 2 MB/s plus headers. A cache of 20,000 such descriptions uses 1.6 GB plus metadata. These figures assume every request needs revalidation. A fresh cache can reduce origin requests too.

The local HTTP server demonstrates the conditional exchange using one representation and one exact tag at a time. The first request downloads a body. The second validates it. A revision change forces another body. The loopback demonstration carries no private data and exercises HTTP semantics only. A deployed client should use HTTPS and normal certificate validation.

## Implementation

Save as `hld-http.py` and run `python hld-http.py` with Python 3.11 or newer.

```python
from http.server import BaseHTTPRequestHandler, HTTPServer
from http.client import HTTPConnection
from threading import Thread

class Catalog(BaseHTTPRequestHandler):
    revision = 1

    def log_message(self, *args):
        pass

    def do_GET(self):
        if self.path != "/courses/7":
            self.send_error(404)
            return
        tag = f'"v{self.revision}"'
        unchanged = self.headers.get("If-None-Match") == tag
        body = f"revision {self.revision}".encode()
        self.send_response(304 if unchanged else 200)
        self.send_header("ETag", tag)
        self.send_header("Cache-Control", "public, max-age=0, must-revalidate")
        if not unchanged:
            self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if not unchanged:
            self.wfile.write(body)

with HTTPServer(("127.0.0.1", 0), Catalog) as server:
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    cached = tag = None
    try:
        for version in (1, 1, 2):
            Catalog.revision = version
            client = HTTPConnection(*server.server_address, timeout=2)
            client.request("GET", "/courses/7",
                           headers={"If-None-Match": tag} if tag else {})
            response = client.getresponse()
            data = response.read()
            if response.status == 200:
                cached, tag = data, response.getheader("ETag")
            else:
                assert response.status == 304 and cached and not data
            print(response.status, len(data), cached.decode())
            client.close()
    finally:
        server.shutdown()
        worker.join()
```

```text
200 10 revision 1
304 0 revision 1
200 10 revision 2
```

## Reading the result

The middle row reports zero transferred body bytes and displays the original revision. The final response changes both the body and the tag. The handler deliberately accepts only its own single exact validator. A production implementation needs full conditional field parsing, weak comparison for If-None-Match, correct variant selection and concurrency-safe snapshots of body and tag.

Matching a bounded revision tag is constant work. Transferring a changed body costs O(bytes). Monitor fresh hits, revalidations, 304 rates and transferred bytes separately. A cache outage can multiply origin load. Combine simultaneous fills and limit fallback traffic. Keep personalized data out of shared caches even when every hop is encrypted.

## Interview questions

### Does HTTPS prevent a shared cache from leaking a response?

A terminating proxy reads the decrypted representation. It still needs correct cache policy and authorization at the resource boundary.

### Why can a high 304 rate coexist with poor latency?

Each validation still waits for the cache or origin and crosses a network. A safe freshness lifetime can eliminate many of those round trips.

### Can a revision number always serve as a strong validator?

Only when it changes for every relevant byte change of that selected representation. Different language, compression or rendering versions can require different tags even when the database row is unchanged.

## Revision

Separate the public body from private state. Reuse fresh responses, validate stale ones and know where each protected connection ends.
