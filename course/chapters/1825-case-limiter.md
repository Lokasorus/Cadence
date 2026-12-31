{"id": "case-limiter", "p": "system", "g": "Case studies", "title": "Distributed rate limiter", "level": "Advanced", "tags": ["Share one quota across three regions without spending it twice", "Case studies"], "prerequisites": "Token buckets, leases and conservation of capacity", "related": ["hld-rate", "hld-locks", "hld-quorum"], "sources": {"Redis · Rate limiting algorithms": "https://redis.io/learn/howtos/ratelimiting", "Redis · INCR": "https://redis.io/docs/latest/commands/incr/", "Google SRE · Managing Critical State": "https://sre.google/sre-book/managing-critical-state/"}, "date": "2027-01-01"}

## Share one quota across three regions without spending it twice

A partner purchases a service plan allowing 1,000 report generations per accounting window across all regions. A separate counter of 1,000 in every region could allow 3,000. A synchronous global check per request enforces a simple limit but adds a remote round trip to the busiest path. The design question is how much capacity a disconnected region may still spend safely.

This hypothetical limiter enforces a strict fixed-window request budget with regional allocations. It is separate from the earlier single-process token bucket. The window is issued by an authoritative coordinator. Clients cannot choose the accounting window, tenant or cost. The policy allows unused credits to expire and favors avoiding overspend over perfect utilization.

```dot
"Quota 1000" -> "East permits 1000"
"Quota 1000" -> "West permits 1000"
"Quota 1000" -> "South permits 1000"
"East permits 1000" -> "Potential 3000"
"West permits 1000" -> "Potential 3000"
"South permits 1000" -> "Potential 3000"
```

## Allocate disjoint rights before serving locally

Store `budget(tenant,window,remaining)` and `grant(id,tenant,window,region,amount)`. `POST /internal/grants` authorizes the region and atomically subtracts the allocation from remaining capacity. A retry with the same grant ID returns the original allocation. Persist the installed grant and the remaining local amount together. Receiving a repeated grant message cannot reset the spend counter.

A regional gateway resolves the current window, looks up the authenticated tenant and conditionally consumes one credit before admitting `POST /reports`. A separate idempotency key may avoid charging repeated logical operations if that is the product promise. Here the unit is admitted attempts. `GET /quota` can report regional availability and an explicitly delayed global estimate. During a partition, a region may spend only already allocated credits until a conservative local cutoff.

Do not redistribute apparently unused rights from an unreachable region without proving it can no longer spend them. If state is lost, recover from durable local receipts or abandon the allocation. For strict boundaries enforce an authoritative window transition or fail closed when clock uncertainty makes the current window ambiguous.

```dot
"Global budget" -> "East grant 400"
"Global budget" -> "West grant 350"
"Global budget" -> "South grant 250"
"East grant 400" -> "Atomic local spend"
"West grant 350" -> "Atomic local spend"
"South grant 250" -> "Atomic local spend"
```

## Worked example

At 90,000 admissions/s across all tenants, a remote 300-byte check per attempt uses 27 MB/s. Fully consumed batches of 100 credits reduce grant traffic to about 900 requests/s and 270 KB/s. At 200 bytes per grant, keeping one hour of that peak grant history requires 648 MB. Partial consumption increases the number of grants relative to useful requests.

The program uses one logical coordinator and serialized regions. A ten-credit budget goes to two regions in unequal batches. A duplicated delivery cannot refill a spent allocation. The third region is denied even when another still has unused rights.

## Implementation

Save as `case-limiter.py` and run `python case-limiter.py` with Python 3.11 or newer.

```python
class Ledger:
    def __init__(self, limit):
        self.left = limit
        self.grants = {}
        self.balance = {}

    def grant(self, key, region, amount):
        if key in self.grants:
            if self.grants[key] != (region, amount):
                raise ValueError("different grant")
            return True
        if amount <= 0 or self.left < amount:
            return False
        self.left -= amount
        self.grants[key] = (region, amount)
        return True

    def install(self, key, region):
        owner, amount = self.grants[key]
        if owner != region:
            raise ValueError("wrong region")
        self.balance.setdefault((region, key), amount)

    def admit(self, region, key, active):
        pair = region, key
        if not active or self.balance.get(pair, 0) == 0:
            return False
        self.balance[pair] -= 1
        return True

q = Ledger(10)
for key, region, amount in [("g1", "east", 6), ("g2", "west", 4)]:
    assert q.grant(key, region, amount)
    q.install(key, region)
used = sum(q.admit("east", "g1", True) for _ in range(8))
q.install("g1", "east")
assert not q.admit("east", "g1", True)
print("east", used, "south grant", q.grant("g3", "south", 1))
assert not q.admit("west", "g2", False)
used += sum(q.admit("west", "g2", True) for _ in range(5))
print("total", used, "remaining", q.left)
assert used == 10
```

```text
east 6 south grant False
total 10 remaining 0
```

## Reading the result

East exhausts six while west still has four. South cannot borrow those rights through an independent coordinator request. The final tally never exceeds ten. The active flag models the window guard. Production derives it from trusted state and uses atomic durable increments. Lookup work is expected constant time per attempt and storage grows with live grants.

Monitor stranded credits, refusal rate, grant latency and total admissions per window. Protect the internal grant API and prevent duplicate regional owners. Smaller grants improve utilization but raise coordination traffic. Approximate asynchronous counters are simpler when occasional overshoot is acceptable.

## Interview questions

### Why is a repeated grant message dangerous?

Resetting the local amount on every delivery allows the same allocation to be consumed repeatedly. Install once under a stable grant ID.

### Can fixed windows still allow a burst at the boundary?

Yes. A caller can spend near the end and again at the next start. Add a rolling or token-bucket control when short-term overload matters.

### How could unused credits move safely?

Freeze the source allocation, durably record its unspent remainder and transfer that verified remainder through an idempotent coordinator transaction before the destination can use it.

## Revision

Conserve the global budget by issuing disjoint grants. Protect installation, consumption and expiration, and measure the availability cost of stranded quota.
