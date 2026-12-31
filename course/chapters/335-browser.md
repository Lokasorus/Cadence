{"id": "browser", "p": "book", "g": "Networks", "title": "Browser URL lifecycle", "level": "Intermediate", "tags": ["From a URL to visible content", "Networks"], "prerequisites": "DNS, TCP, TLS and HTTP", "related": ["dns", "http", "tls"], "sources": {"How the web works - Learn web development | MDN": "https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Web_standards/How_the_web_works", "IETF · RFC 9110": "https://www.rfc-editor.org/rfc/rfc9110.html", "IETF · RFC9114": "https://www.rfc-editor.org/rfc/rfc9114.html", "QUIC Protocol - GeeksforGeeks": "https://www.geeksforgeeks.org/javascript/quic-protocol/"}, "date": "2026-12-31"}

## From a URL to visible content

A reader opens `https://study.example/guide?week=2#tasks`. The scheme chooses HTTPS, the hostname identifies the service, and the path and query identify the requested target. The fragment is handled by the browser. It is absent from the HTTP request target.

The browser checks available local state, including cached responses and reusable connections. On a cold network path it resolves a name, establishes transport and negotiates a secure protocol. With HTTP/2 this commonly involves TCP and TLS. HTTP/3 uses QUIC. A warm connection changes the timing before a single application byte is exchanged.

As HTML arrives, parsing builds a document tree and discovers dependencies. CSS supplies style rules. Some scripts can block parsing. The engine computes styles and layout, paints and composites visible content. First response byte, first visible text and a fully interactive page can occur at very different times.

```dot
"Parse URL" -> "Cache and connection checks" -> "Fetch HTML"
"Fetch HTML" -> "Parse document"
"Parse document" -> {"Discover style sheet" "Build document tree"}
{"Discover style sheet" "Build document tree"} -> "Style and layout" -> "Paint"
```

## Worked example

Assume a 20 ms DNS lookup, 40 ms network round trip, one round trip each for TCP and TLS, 15 ms server work and 5 ms to transfer small HTML. The first byte arrives at 155 ms. A necessary style sheet discovered at 160 ms needs another 40 ms plus 10 ms transfer. Layout and paint cost 8 ms. A nonblocking image fetched concurrently takes 120 ms from discovery.

## Implementation

Save as `browser.py` and run `python browser.py` with Python 3.11 or newer.

```python
from urllib.parse import urlsplit

url = urlsplit("https://study.example/guide?week=2#tasks")
target = (url.path or "/") + ("?" + url.query if url.query else "")
def timing(warm):
    rtt = 40
    setup = 0 if warm else 20 + 2*rtt
    first = setup + rtt + 15
    discovery = first + 5
    css = discovery + rtt + 10
    image = discovery + 120
    return first, css + 8, max(css + 8, image)

print(target)
print("cold", timing(False))
print("warm", timing(True))
assert target == "/guide?week=2"
assert timing(False) == (155, 218, 280)
assert timing(True)[1] == 118
```

```text
/guide?week=2
cold (155, 218, 280)
warm (55, 118, 180)
```

## Reading the result

The warm calculation assumes a live reusable connection with uncached content. The two resources can progress in parallel. Adding both durations would wrongly serialize them. The code uses constant work for a fixed dependency graph. For a larger acyclic graph compute each finish time from its latest required predecessor. Actual browser traces can reveal earlier discovery, contention, redirects and CPU stalls missing from this model.

## A second case · HTTP/2, HTTP/3 and QUIC

HTTP/2 interleaves frames from several requests over one ordered TCP connection. TCP must deliver bytes in sequence, so a missing segment can delay later frames even if they belong to other requests. HTTP/3 uses QUIC streams with independent delivery order inside each stream.

Imagine eight simultaneous image requests and a lost packet carrying only stream three. TCP could hold up data for all eight. QUIC can deliver available bytes from the other seven while it recovers what stream three lost.

Several streams can share one packet, and congestion control still covers the connection. Independent delivery cannot guarantee that other requests avoid every slowdown.

## Interview questions

### Why can a fast server still produce a slow first paint?

Connection setup, blocking resources and main-thread work all lie outside server execution time.

### Does the fragment reach the origin in the request target?

No. It selects a location or client-side state after the resource is obtained.

### When would optimizing the image improve first paint here?

Only if it became a required dependency or competed for a bottleneck affecting that path. In the independent trace it affects final completion alone.

## Revision

Separate navigation, connection setup, response timing and rendering. Optimize the dependencies that determine the metric being measured.
