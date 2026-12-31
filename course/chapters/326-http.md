{"id": "http", "p": "book", "g": "Networks", "title": "HTTP and HTTPS", "level": "Intermediate", "tags": ["Validating a saved representation", "Networks"], "prerequisites": "TCP and request-response protocols", "related": ["tls", "browser"], "sources": {"Hypertext Transfer Protocol - HTTP - GeeksforGeeks": "https://www.geeksforgeeks.org/html/what-is-http/", "HyperText Transfer Protocol Secure - HTTPS - GeeksforGeeks": "https://www.geeksforgeeks.org/html/explain-working-of-https/", "IETF · RFC 9110": "https://www.rfc-editor.org/rfc/rfc9110.html"}, "date": "2026-12-31"}

## Validating a saved representation

Opening the same study guide twice should be cheap. HTTP defines the meaning of a request and response independently of the connection carrying them. A resource is identified by a URI. A representation is one version of its data, such as a particular language or encoding. A client sends a method, a target, fields and sometimes content. The server returns a status, fields and possibly content.

GET retrieves a representation. PUT asks to replace the target state and is idempotent. POST asks the resource to process the supplied content and generally cannot be retried blindly. HTTPS protects HTTP in transit with an authenticated secure connection. An HTTPS response can still be stale or contain an application error.

A fresh stored response might need no network request at all. Once validation is required, a client can send the entity tag it saved in `If-None-Match`. For a matching GET the server can send 304 without a representation body. The client reuses its own copy and updates metadata.

```dot
"GET with stored tag" -> "Current tag matches?"
"Current tag matches?" -> "304 · reuse body" [label="yes"]
"Current tag matches?" -> "200 · store new body and tag" [label="no"]
```

## Worked example

A guide begins at revision 7 with four bytes of content. The first read downloads them. A repeat read validates tag 7 and consumes zero body bytes. An editor then extends the guide to six bytes and advances the tag. The stale client must receive all six bytes. Total response payload is ten bytes across three requests.

## Implementation

Save as `http.py` and run `python http.py` with Python 3.11 or newer.

```python
def get(revision, data, supplied=None):
    tag = f'"rev-{revision}"'
    if supplied == tag:
        return 304, tag, b""
    return 200, tag, data

cached = tag = None
total = 0
for rev, body in [(7,b"read"), (7,b"read"), (8,b"reader")]:
    status, tag, payload = get(rev, body, tag)
    if status == 200:
        cached = payload
    total += len(payload)
    assert cached == body
    print(status, tag, len(payload), cached)
assert total == 10
```

```text
200 "rev-7" 4 b'read'
304 "rev-7" 0 b'read'
200 "rev-8" 6 b'reader'
```

## Reading the result

Only a 200 replaces the stored bytes. Treating a 304 as an empty document would erase valid content. Comparing one fixed-size version token costs constant work, while sending a full representation takes linear bandwidth. This example assumes one variant and one strong tag. HTTP also defines lists, weak comparison for this header and wildcard semantics. Use an HTTP library for parsing. Vary the cache key when request fields affect selection.

## A second case · HTTP methods, status and caching

HTTP methods describe the operation a client intends. Repeating a PUT should leave the requested resource in the same intended state. A successful GET can return an entity tag identifying a representation. When revalidation is needed, the client sends that tag with If-None-Match.

The first request returns status 200 with an 80 kB body. Nine later validations return 304 if the representation is unchanged. Across ten requests, response bodies consume 80 kB instead of 800 kB, saving 720 kB in the model.

A 304 still requires a round trip. A fresh reusable cached response can avoid contacting the origin until validation is required.

## Interview questions

### Can a 304 remove all latency?

A validation still incurs a round trip and server work. A usable fresh entry can avoid that trip.

### Is retrying PUT guaranteed to return the same status?

Idempotence concerns the intended state. Creation might return 201 while replacement returns 204.

### How can two editors avoid a lost update?

Send a strong saved tag with If-Match. Check it atomically with the mutation and fail the outdated write with 412 so the editor can reconcile.

## Revision

Separate resource, representation and validator. Freshness avoids a request, validation saves a body, and HTTPS protects the exchange.
