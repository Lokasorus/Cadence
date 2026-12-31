{"id": "proxies", "p": "book", "g": "Networks", "title": "Proxies", "level": "Intermediate", "tags": ["Deciding which side an intermediary represents", "Networks"], "prerequisites": "HTTP and request headers", "related": ["http", "tls"], "sources": {"Proxy servers and tunneling - HTTP | MDN": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Proxy_servers_and_tunneling", "IETF · RFC 1928": "https://www.rfc-editor.org/rfc/rfc1928.html", "IETF · RFC 9110": "https://www.rfc-editor.org/rfc/rfc9110.html"}, "date": "2026-12-31"}

## Deciding which side an intermediary represents

A forward proxy acts for clients that want a controlled path to other services. A reverse proxy sits in front of one or more origins. The public URL can stay constant while the reverse proxy routes requests to different backends. Its responsibilities can include TLS termination, compression, caching and balancing.

An intermediary that terminates HTTP can interpret paths and headers. A tunnel instead forwards bytes. When end-to-end TLS runs inside a tunnel, the forwarding intermediary does not have the clear HTTP body simply because it carries the traffic. SOCKS is another way to relay connections at a different layer.

A shared cache creates an important correctness problem. The URL alone might identify several representations. Cache only explicitly shareable responses, separate relevant variants and treat personalized content conservatively.

```dot
"Reader" -> "Shared reverse proxy"
"Shared reverse proxy" -> "Fresh language variant" [label="hit"]
"Shared reverse proxy" -> "Guide origin" [label="miss"]
"Shared reverse proxy" -> "Account origin" [label="private"]
```

## Worked example

A catalog accepts English and Hindi. Four requests ask for English, Hindi, English and a private English view. A path-only key would return the first English response to the Hindi reader. A (path, language) key yields one shared hit. The private request always goes to its own handler.

## Implementation

Save as `proxies.py` and run `python proxies.py` with Python 3.11 or newer.

```python
cache = {}
def route(path, language, private=False):
    if private or path != "/guide":
        return "bypass", "personal"
    key = (path, language)
    if key in cache:
        return "hit", cache[key]
    body = {"en":"Welcome", "hi":"Namaste"}[language]
    cache[key] = body
    return "miss", body

results = [route("/guide", lang) for lang in ["en","hi","en"]]
results.append(route("/guide", "en", private=True))
for pair in results:
    print(pair)
assert results[1][1] == "Namaste"
assert results[2][0] == "hit" and len(cache) == 2
assert results[-1][0] == "bypass"
```

```text
('miss', 'Welcome')
('miss', 'Namaste')
('hit', 'Welcome')
('bypass', 'personal')
```

## Reading the result

The fixture assumes normalized languages, a single host and fresh entries during this trace. A dictionary lookup costs expected constant time for bounded keys. Memory grows with distinct variants and body sizes. Production caches must implement HTTP freshness, authorization and Vary semantics, enforce size limits and avoid sharing private data. A miss can also create simultaneous origin requests for the same key.

## Interview questions

### What separates a reverse proxy from a forward proxy?

The former represents origin services to clients. The latter represents clients when contacting destinations.

### Who should supply a forwarded client identity?

Accept it only through a configured trusted intermediary that controls how incoming metadata is handled. Never infer authorization from an arbitrary client header.

### How could a popular entry expiring overload the origin?

Many callers might miss simultaneously. Coalesce matching fetches and consider permitted stale responses while revalidating.

## Revision

Identify the represented party, TLS endpoints, routing rule and exact conditions under which a response may be shared.
