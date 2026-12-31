{"id": "hld-balancer", "p": "system", "g": "Communication", "title": "Load balancers", "level": "Intermediate", "tags": ["Drain a replica without interrupting its active requests", "Communication"], "prerequisites": "Health checks, connections and service replicas", "related": ["hld-gateway", "hld-scale"], "sources": {"Using nginx as HTTP load balancer": "https://nginx.org/en/docs/http/load_balancing.html", "Google SRE - Boost Efficacy with Network Load Balancer": "https://sre.google/sre-book/load-balancing-datacenter/", "Autoscaling Guidance - Azure Architecture Center | Microsoft Learn": "https://learn.microsoft.com/en-us/azure/architecture/best-practices/auto-scaling"}, "date": "2026-12-31"}

## Drain a replica without interrupting its active requests

An API is deployed on three hosts. During a release the operator stops one immediately after removing it from the backend list. Some requests fail anyway. The router has stopped choosing that host for new work, but it still has accepted requests and persistent connections. Safe removal must account for both routing state and work already admitted.

A load balancer distributes traffic among eligible backends. A transport-level balancer usually selects a backend for a connection. An HTTP-aware balancer can inspect requests and may choose a different upstream for each request. A long-lived connection or an upgraded WebSocket can remain attached to one backend for its lifetime. Equal connection counts do not imply equal work.

```dot
"Router" -> "Replica A"
"Router" -> "Replica B"
"Replica A" -> "Two active requests"
"Replica A" -> "Immediate stop"
```

## Model the lifecycle

Maintain `backend(id,state,active,generation)`. A starting instance warms dependencies and becomes ready before receiving traffic. A draining instance refuses new assignments but completes existing work. A removed instance is no longer selectable. Use readiness to decide whether to send traffic and liveness to decide whether the process needs intervention. A slow shared dependency can make all replicas appear unhealthy if the probe is too broad.

An authorized rollout controller marks a backend draining, waits for routing changes to propagate and monitors the active request count. A service can expose separate readiness and status endpoints with minimal diagnostic information. Normal `GET /catalog` and `PUT /bookmarks/{id}` calls use shared durable state so routing changes do not strand user sessions. Mutations need a recoverable result if a process dies mid-request.

```dot
"New requests" -> {"Ready A" "Ready C"}
"Old requests" -> "Draining B"
"Draining B" -> "Finish outstanding work"
"Finish outstanding work" -> "Remove B"
```

## Worked example

Each host safely serves 250 requests/s. At a 450 request/s peak, losing one leaves capacity for 500/s. At 6 KB per response this is 2.7 MB/s of outbound payload. If each surviving host holds 120 active requests with 32 KB of working memory each, allow 7.68 MB across those requests before connection overhead.

The program uses unique request IDs and a single routing event loop. It assigns five requests, drains A, routes a sixth and tries to retire A before its work finishes. A duplicate completion must never decrement another request's count.

## Implementation

Save as `hld-balancer.py` and run `python hld-balancer.py` with Python 3.11 or newer.

```python
class Pool:
    def __init__(self, names):
        self.state = dict.fromkeys(names, "ready")
        self.active = {name:set() for name in names}
        self.owner = {}

    def start(self, request):
        if request in self.owner:
            raise ValueError("already active")
        choices = [n for n,s in self.state.items() if s == "ready"]
        if not choices:
            raise RuntimeError("busy")
        node = min(choices, key=lambda n:(len(self.active[n]), n))
        self.active[node].add(request)
        self.owner[request] = node
        return node

    def drain(self, node):
        if self.state[node] == "ready":
            self.state[node] = "draining"

    def finish(self, request):
        node = self.owner.pop(request, None)
        if node is not None:
            self.active[node].remove(request)

    def retire(self, node):
        if self.state[node] != "draining" or self.active[node]:
            return False
        self.state[node] = "removed"
        return True

pool = Pool(["A","B","C"])
print([pool.start(i) for i in range(5)])
pool.drain("A")
print(pool.start(5), pool.retire("A"))
pool.finish(0)
pool.finish(0)
assert not pool.retire("A")
pool.finish(3)
print(pool.retire("A"), pool.state)
```

```text
['A', 'B', 'C', 'A', 'B']
C False
True {'A': 'removed', 'B': 'ready', 'C': 'ready'}
```

## Reading the result

A owns requests zero and three. After it begins draining, C receives request five. Removing zero twice leaves three intact. Retirement succeeds only after three completes. Selecting a host scans O(n) backends. Expected completion cost is constant under ordinary hashing. Space grows with backends and active requests. A real distributed balancer may only know its own outstanding assignments. The backend must also participate in shutdown.

Set a bounded drain deadline for long streams, signal reconnect where supported and preserve replay cursors. Reserve capacity for deployments. Monitor assignments to draining hosts, active connections, forced closures and health transitions. If a host crashes, graceful drain is unavailable. Retry safe reads within deadline and reconcile ambiguous writes.

## Interview questions

### Why can a healthy process remain unready?

It may still be warming caches, loading configuration or draining before shutdown. Restarting it simply because it is unready can prolong the disruption.

### Why add a generation number?

A new process may reuse an address or logical host name. Delayed health or completion events for a previous process should not change the new process's state. The fixture uses one lifetime per host.

### What if no healthy targets remain?

Fail fast with a controlled unavailable response or serve an approved fallback. Avoid unbounded queues and probe storms. Check whether the health signal itself depends on a shared service that is failing.

## Revision

Eligibility controls new assignments. Tracked work controls retirement. Capacity and recovery policy determine whether the transition is safe.
