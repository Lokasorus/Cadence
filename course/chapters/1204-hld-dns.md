{"id": "hld-dns", "p": "system", "g": "Communication", "title": "DNS", "level": "Intermediate", "tags": ["Plan a DNS cutover around caches that you cannot flush", "Communication"], "prerequisites": "Recursive resolution, IP addresses and TTL", "related": ["dns", "hld-availability"], "sources": {"IETF · RFC 1034": "https://www.rfc-editor.org/rfc/rfc1034.html", "IETF · RFC1035": "https://www.rfc-editor.org/rfc/rfc1035.html", "IETF · RFC2308": "https://www.rfc-editor.org/rfc/rfc2308.html"}, "date": "2026-12-31"}

## Plan a DNS cutover around caches that you cannot flush

A campus API is moving between two regions. The operations team changes an address at noon and immediately shuts down the old hosts. Some phones keep reaching the old region while new clients reach the new one. An authoritative DNS change updates a source of answers. Previously cached answers retain their existing lifetimes.

A device typically asks a recursive resolver. That resolver can use cached records or query the hierarchy to obtain an authoritative answer. Each cached resource record set has a time to live, or TTL. A cache that received a 3,600-second answer at 11:59 can ordinarily reuse it until 12:59. Changing the authoritative TTL at noon does not rewrite that cached value. Applications can also reuse established connections without resolving the name again.

```dot
"Phone" -> "Recursive resolver"
"Recursive resolver" -> "Cached old address"
"Fresh resolver" -> "Authority"
"Authority" -> "New address"
```

## Move traffic without splitting write authority

Represent a routing change as `record(name,type,addresses,ttl,revision)`. An authenticated deployment controller proposes an updated version. Validate the new region's capacity, server identity and access to the authoritative data before publishing the change. The public `GET /courses` and `PUT /notes/{id}` contracts should remain valid through either address. During the overlap both entry points must agree on one write authority for each note.

Lower the TTL at least one previous cache lifetime before the cutover and verify the authoritative answers. Bring the new endpoint into service, switch the record and leave the old endpoint serving or forwarding during the drain. Monitor actual old-region traffic, connection age and error rates before retirement. Keep a rollback route ready. A rollback is another cache-dependent change.

```dot
"Authoritative answer" -> "Resolving clients"
"Resolving clients" -> {"Old edge draining" "New edge"}
"Old edge draining" -> "Shared write authority"
"New edge" -> "Shared write authority"
```

## Worked example

Model 30,000 independent busy recursive caches for one address record. With continuous demand, a 3,600-second TTL implies roughly 8.3 refreshes/s on average. At 60 seconds the rough rate is 500/s. With 400 bytes per answer that is 200 KB/s of response payload. Actual traffic can bunch after synchronized expiry. A control plane keeping 50,000 record sets of 300 bytes each needs about 15 MB before history and replication.

The program compares a TTL reduction made at cutover with one published an hour earlier. A resolver refreshes at second 3599. The address switches at 3600. Its cached address remains usable until the stored expiration.

## Implementation

Save as `hld-dns.py` and run `python hld-dns.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass
class Cache:
    address: str = ""
    expiry: int = 0
    queries: int = 0

    def resolve(self, now, lower_at):
        if now >= self.expiry:
            self.queries += 1
            self.address = "old" if now < 3600 else "new"
            self.expiry = now + (60 if now >= lower_at else 3600)
        return self.address

for lower in (3600, 0):
    cache = Cache()
    history = [(t, cache.resolve(t, lower)) for t in (3599,3600,3658,3659,7199)]
    print(lower, history)
    assert history[1][1] == "old"
    assert history[3][1] == ("old" if lower == 3600 else "new")
    assert history[-1][1] == "new"
print("expected refreshes/s", 30_000 // 60)
```

```text
3600 [(3599, 'old'), (3600, 'old'), (3658, 'old'), (3659, 'old'), (7199, 'new')]
0 [(3599, 'old'), (3600, 'old'), (3658, 'old'), (3659, 'new'), (7199, 'new')]
expected refreshes/s 500
```

## Reading the result

With the late change the resolver retains the old address for 3,599 seconds after cutover. With the early change it refreshes after 59 seconds. Lookup is O(1) in this single-record model. Real caches key by name, type and class and may prefetch, cap lifetimes or serve stale data under defined conditions. The example assumes ordinary positive caching and a lookup at each listed time.

A missing name can also be cached. When creating a new hostname, account for negative responses that resolvers obtained before the record existed. Verify the record and certificate ahead of rollout. Track DNS resolution failures separately from application errors. A successful lookup does not establish a healthy endpoint.

## Interview questions

### Why not use a one-second TTL forever?

Short lifetimes increase resolver and authoritative traffic, make outages more visible on cache misses and cannot force applications to close established connections.

### How long should the old region remain available?

Start from the prior positive TTL, then consider resolver behavior, connection reuse and observed traffic. Continue draining until the remaining impact is acceptable and a tested fallback exists.

### Would two healthy addresses guarantee safe writes during migration?

Address reachability says nothing about data ownership. Route mutations to one authoritative writer or a coordinated store. Independent writers can accept conflicting edits even when every DNS answer is valid.

## Revision

Lower the TTL early, overlap the serving regions, keep one write contract and retire the old path from traffic evidence.
