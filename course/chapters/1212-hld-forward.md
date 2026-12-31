{"id": "hld-forward", "p": "system", "g": "Communication", "title": "Forward proxies", "level": "Intermediate", "tags": ["Control outgoing document traffic on behalf of clients", "Communication"], "prerequisites": "HTTP requests, TLS and shared caching", "related": ["proxies", "hld-reverse", "hld-http"], "sources": {"Proxy servers and tunneling - HTTP | MDN": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Proxy_servers_and_tunneling", "IETF · RFC 9110": "https://www.rfc-editor.org/rfc/rfc9110.html", "IETF · RFC9111": "https://www.rfc-editor.org/rfc/rfc9111.html"}, "date": "2026-12-31"}

## Control outgoing document traffic on behalf of clients

A university wants managed classroom computers to retrieve public manuals through an approved outbound service. The external publishing sites have no relationship with that service. A forward proxy acts for clients reaching destinations selected by those clients. A reverse proxy, by comparison, represents the site receiving requests. The direction of responsibility matters when deciding who configures trust, billing and access policy.

A client using an explicit HTTP proxy can send a request containing the target URI. For HTTPS, CONNECT can request a tunnel to a permitted destination. After establishment, the browser normally negotiates TLS with the origin through that tunnel. The proxy handling an opaque tunnel can account for traffic volume and the requested endpoint, but cannot use encrypted response headers to decide whether a particular document is reusable.

```dot
"Classroom A" -> "Publisher"
"Classroom B" -> "Publisher"
"Classroom C" -> "Publisher"
```

## Identify the representation available to the intermediary

For documents that an application is authorized to share, a separate managed repository can retrieve explicitly public versions and expose them under its own approved service. Keep this separate from tunnel accounting. Never assume an ordinary encrypted tunnel provides access to reusable object bytes. In the public repository, key approved entries by publisher, document, version and selected representation. A private response or a response marked no-store cannot enter the shared collection.

An administrator publishes `policy(destination,allowed,revision)`. The managed application checks the current policy before a download and records `usage(group,window,bytes)` with limited retention. A publisher update creates a new version. A reader asks for a specific document and receives it only if the relevant policy permits access. The example concentrates on capacity accounting, with no live network forwarding.

```dot
"Managed devices" -> "Outbound policy"
"Outbound policy" -> "Approved tunnel"
"Approved tunnel" -> "Publisher"
"Managed devices" -> "Public repository"
"Public repository" -> "Versioned manuals"
```

## Worked example

One class downloads a 4 MB manual 100 times in a minute. A plain tunnel carries 400 MB from the publisher, roughly 53.3 Mb/s averaged over that minute. An authorized repository that fetches a single public version once needs 4 MB of external transfer on a cold cache. Its local link still carries 400 MB. A set of 2,000 current manuals at 4 MB needs 8 GB before additional variants.

The fixture compares accounting for these distinct deployments. It includes a revised document and a private response. The private bytes are always counted as individual transfers. No actual tunnel, document or user identity is used.

## Implementation

Save as `hld-forward.py` and run `python hld-forward.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Download:
    publisher: str
    document: int
    revision: int
    size: int
    shareable: bool

def account(events, repository):
    stored = set()
    downstream = external = 0
    for item in events:
        key = (item.publisher, item.document, item.revision)
        downstream += item.size
        reusable = repository and item.shareable
        if not reusable or key not in stored:
            external += item.size
        if reusable:
            stored.add(key)
    return external, downstream, len(stored)

manual = Download("campus", 7, 1, 4_000_000, True)
revised = Download("campus", 7, 2, 4_000_000, True)
private = Download("campus", 8, 1, 500_000, False)
traffic = [manual] * 100 + [revised] * 2 + [private] * 2
print("opaque", account(traffic, False))
print("managed", account(traffic, True))
assert account(traffic, True) == (9_000_000, 409_000_000, 2)
assert account([private] * 2, True)[2] == 0
```

```text
opaque (409000000, 409000000, 0)
managed (9000000, 409000000, 2)
```

## Reading the result

The two public versions require two separate external fetches in the managed repository. The two private transfers add another megabyte. Both paths deliver 409 MB to clients. The model assumes an immutable single representation per revision and no evictions. A real cache must also respect freshness, authorization, content negotiation and explicit invalidation.

Processing n entries takes expected O(n) time and O(u) metadata for u unique shareable versions. Track outbound bytes, concurrent tunnels, policy errors and cache savings independently. If the policy service is unavailable, apply a documented last-known policy or reject requests according to the institution's requirements. Protect usage data and avoid collecting document contents or unnecessary browsing history.

## Interview questions

### Who chooses the destination?

The client requests the external destination through a configured forward proxy. In a reverse proxy deployment the receiving operator maps its public routes to backend services.

### Does a forward proxy automatically save bandwidth?

It can only reuse representations it is permitted and able to cache. An opaque TLS tunnel still transfers the encrypted object for each request. Connection management and policy enforcement may be useful independently.

### How do you keep a managed repository current?

Publish immutable revisions, validate metadata freshness against the publisher and expire revoked content under a defined policy. Include language and encoding in variant identity when those choices affect delivered bytes.

## Revision

Identify whose requests the proxy represents and what it can actually observe. Size external and client-facing links independently.
