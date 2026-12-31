{"id": "hld-capacity", "p": "system", "g": "Fundamentals", "title": "Capacity estimates", "level": "Intermediate", "tags": ["Size a fleet that survives losing a zone", "Fundamentals"], "prerequisites": "Peak traffic, storage units and failure domains", "related": ["hld-scale", "hld-bandwidth"], "sources": {"Autoscaling Guidance - Azure Architecture Center | Microsoft Learn": "https://learn.microsoft.com/en-us/azure/architecture/best-practices/auto-scaling", "Google SRE · Handling overload": "https://sre.google/sre-book/handling-overload/", "Reliability - AWS Well-Architected Framework": "https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/welcome.html"}, "date": "2026-12-31"}

## Size a fleet that survives losing a zone

A team divides peak requests per second by the best rate observed on a single server. The result looks affordable until one zone becomes unavailable. Traffic moves to the survivors, caches turn cold and an otherwise healthy database reaches its connection limit. Capacity planning has to satisfy several constraints at the same time.

Use a hypothetical reading list service. Students save and retrieve documents. `PUT /list/{document}` inserts a membership row keyed by owner and document. `GET /list?after=…` pages through the owner's entries ordered by creation time and document ID. An authenticated owner can retry a save safely because the membership key is unique. Avoid an unbounded response by limiting each page to twenty records. Store an index on owner, creation time and document ID.

## Identify independent budgets

Suppose a representative mixed workload test finds 250 requests/s per process at the latency target. Keep a planning limit of 80% of that rate for variability. That leaves 200 requests/s per process. Do not multiply by a second reserve factor for the same variability. A zone outage is a separate requirement.

```dot
"Peak 2200 requests/s" -> "11 processes"
"11 processes" -> "One zone"
"One zone" -> "Database"
```

Distribute replicas evenly across three zones. Require the remaining two zones to serve the full peak. The database has 400 available application connections after administrative reserves. Each process can open at most 20. Check the steady fleet against this ceiling as well as any temporary rollout surge. Ensure storage has independent failover and test cold-cache demand. The diagram shows the normal deployment before a zone failure.

```dot
"Traffic router" -> {"Zone A / 6" "Zone B / 6" "Zone C / 6"}
"Zone A / 6" -> "Connection budget"
"Zone B / 6" -> "Connection budget"
"Zone C / 6" -> "Connection budget"
"Connection budget" -> "Replicated store"
```

## Worked example

At 2,200 peak requests/s and 200 safe requests/s per process, eleven survivors suffice. With two surviving zones each needs six processes after rounding up. Deploy eighteen total. Twelve survive a failure and provide 2,400 requests/s. Eighteen pools consume up to 360 connections. A three-process rolling surge could request 420 and exceed the limit.

Assume 90% reads at peak and 12 KB per read. Peak outbound read payload is 23.76 MB/s. With two million new entries per day, 180 days of retention, 200 bytes per entry, a 1.5 multiplier for indexes and three full copies, stored data reaches 324 GB. Add separate allowances for backups and temporary rebuilds.

## Implementation

Save as `hld-capacity.py` and run `python hld-capacity.py` with Python 3.11 or newer.

```python
from math import ceil

def fleet(peak, measured, zones, lost, pool, connections):
    if not (0 <= lost < zones and measured > 0 and peak > 0 and pool > 0):
        raise ValueError("invalid plan")
    safe = measured * 80 // 100
    if not safe:
        raise ValueError("capacity below one request per second")
    per_zone = ceil(peak / ((zones-lost) * safe))
    total = zones * per_zone
    survivors = (zones-lost) * per_zone * safe
    extra = connections // pool - total
    if extra < 0:
        raise ValueError("connection limit")
    return per_zone, total, survivors, extra

plan = fleet(2200, 250, 3, 1, 20, 400)
print("per zone, total, survivor rate, surge slots", plan)
assert plan == (6, 18, 2400, 2)
try:
    fleet(2200, 250, 3, 1, 25, 400)
except ValueError as exc:
    print(exc)
print("storage GB", 2_000_000 * 180 * 200 * 3 // 2 * 3 / 10**9)
```

```text
per zone, total, survivor rate, surge slots (6, 18, 2400, 2)
connection limit
storage GB 324.0
```

## Reading the result

The first plan allows a two-instance rollout surge under the pool constraint. A 25-connection configuration fails even without a surge. Lower pool sizes can increase connection waits, so rerun the original benchmark after changing them. The calculation is O(1) per scenario. It assumes uniform routing, interchangeable replicas and a stable request mix.

Validate every tier under the failure scenario. At a 95% read hit rate, about 99 reads/s reach the store at peak. A cold cache can send all 1,980 reads/s to it, alongside 220 writes/s. Monitor connection wait, cache fill concurrency and oldest pending writes. Prewarm or limit fills and keep the membership write authoritative during degradation. Do not return an empty personal list when the backing store is unavailable.

## Interview questions

### Why round per zone rather than round the total?

The requirement applies after losing a zone. With equal placement, each surviving zone needs enough whole instances to cover its share. A rounded total alone can hide a placement that fails after the largest zone disappears.

### Does having enough connections prove database capacity?

A connection is permission to submit work. CPU, storage latency, locks and query plans still determine the safe rate. Measure the intended read and write mix against the actual store.

### How would you plan for growth?

Forecast peak demand separately from retained data, test a plausible high-growth scenario and compare the time until each constraint binds with provisioning lead time. Prioritize the first resource that cannot be expanded quickly.

## Revision

Calculate usable capacity per node, surviving capacity per zone, shared dependency budgets and storage growth. Validate the plan under loss and recovery.
