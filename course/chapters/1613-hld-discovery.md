{"id": "hld-discovery", "p": "system", "g": "Distributed systems", "title": "Service discovery", "level": "Intermediate", "tags": ["Route to a changing set of healthy workers", "Distributed systems"], "prerequisites": "DNS, load balancing and health checks", "related": ["hld-dns", "hld-balancing", "hld-heartbeats"], "sources": {"Kubernetes · Services": "https://kubernetes.io/docs/concepts/services-networking/service/", "etcd · API concepts": "https://etcd.io/docs/v3.6/learning/api/", "IETF · RFC1035": "https://www.rfc-editor.org/rfc/rfc1035.html"}, "date": "2027-01-01"}

## Route to a changing set of healthy workers

A mobile backend calls a rendering service by a hardcoded address. During a rollout the old container exits and the new one receives another address. A rebuild of every caller would turn routine replacement into a coordinated release. Service discovery maps a stable logical name to the current destinations that can serve it.

There are two common places to make this decision. A client can resolve an endpoint list and choose a target itself. A server-side proxy can expose a stable virtual address and select a backend on behalf of the caller. Kubernetes Services provide a useful example of stable naming with changing backing endpoints. Headless Services support direct discovery without a normal cluster virtual IP. Which path a deployment actually takes depends on its networking configuration.

```dot
"API" -> "Pinned address A"
"Pinned address A" -> "Container removed"
"New worker B" -> "No callers"
```

## Reconcile snapshots and watches

Here a registry holds `endpoint(service,instance,address,ready,zone)`. An authorized controller updates readiness and removes terminated instances. `GET /services/render` returns a complete snapshot with a revision. A client subscribes to later changes, builds an immutable candidate set and selects a ready instance on each request. Existing persistent connections may continue after removal. Drain old connections separately before shutdown.

The demonstration uses a dedicated consecutive sequence for this service. An unexpected jump demands another snapshot because an endpoint removal may have been lost. Many real registries use global revisions that skip unrelated changes. There the watch API's resume token and history-expiry signal determine when to relist. Do not infer a gap from arithmetic on an opaque token. Bound the time an isolated client can continue using a stale view.

```dot
"Controller" -> "Versioned directory"
"Versioned directory" -> "Snapshot and changes"
"Snapshot and changes" -> "Client cache"
"Client cache" -> "Ready worker B"
"Client cache" -> "Ready worker C"
```

## Worked example

Assume 5,000 callers refresh every five seconds. That averages 1,000 lookups/s, with a possible burst of 5,000 if starts align. A directory of 100 endpoints at 120 bytes each costs 12 KB per client and 12 MB/s across those full refreshes. A 160-byte change pushed once per second to each caller costs 800 KB/s before connection overhead. Watches also need connection capacity and a way to recover missed updates.

The program tests duplicate updates, a missing sequence, a full relist and a temporary loss of every ready endpoint. It implements a local client directory with a deterministic choice policy.

## Implementation

Save as `hld-discovery.py` and run `python hld-discovery.py` with Python 3.11 or newer.

```python
class Directory:
    def __init__(self):
        self.revision = -1
        self.valid = False
        self.items = {}
        self.next = 0

    def snapshot(self, revision, records):
        if revision < self.revision:
            return
        self.items = dict(records)
        self.revision = revision
        self.valid = True

    def update(self, revision, address, ready):
        if revision <= self.revision:
            return
        if not self.valid or revision != self.revision + 1:
            self.valid = False
            return
        if ready is None:
            self.items.pop(address, None)
        else:
            self.items[address] = ready
        self.revision = revision

    def choose(self):
        pool = sorted(k for k, ready in self.items.items() if ready)
        if not self.valid or not pool:
            return None
        address = pool[self.next % len(pool)]
        self.next += 1
        return address

directory = Directory()
directory.snapshot(8, {"A": True, "B": False})
print(directory.choose())
directory.update(9, "B", True)
directory.update(9, "B", False)
print(directory.choose())
directory.update(11, "C", True)
assert directory.choose() is None
directory.snapshot(11, {"B": True, "C": True})
print(directory.choose(), directory.choose())
directory.update(12, "B", None)
directory.update(13, "C", False)
print("available", directory.choose())
```

```text
A
B
B C
available None
```

## Reading the result

B is initially warming up. The duplicate revision cannot undo readiness. Missing revision 10 invalidates selection. Relisting removes A and supplies B and C. The final removal and drain return no destination. Sorting n endpoints on each request costs O(n log n). Sort once per update and publish an immutable array for constant-time round robin on busy clients.

Observe endpoint count, watch reconnects, snapshot age and errors by destination. Authenticate registrations, constrain addresses to intended services and verify the service identity on connections. A proxy can centralize these checks for a mixed-language fleet. DNS with bounded caching is simpler when endpoint turnover is slow.

## Interview questions

### Why might traffic continue to a removed endpoint?

Clients may cache an earlier answer or reuse an open connection after the directory changed. Track draining and connection lifetimes as well as DNS expiry.

### What should a client do when the directory is empty?

Fail quickly or use an explicitly approved fallback. Silently choosing an unready endpoint defeats the readiness contract.

### How can recovery overwhelm the registry?

Many broken watches can request full snapshots simultaneously. Spread reconnects, coalesce refreshes per process and resume from retained history when possible.

## Revision

Give services stable names, distribute readiness changes and define the recovery boundary for stale views. Handle persistent connections independently.
