{"id": "hld-cloud", "p": "system", "g": "Production", "title": "Cloud", "level": "Intermediate", "tags": ["Size a service for a zone loss as well as a normal day", "Production"], "prerequisites": "Compute, storage, failure domains and traffic estimates", "related": ["hld-capacity", "hld-multiregion"], "sources": {"NIST · The Definition of Cloud Computing": "https://csrc.nist.gov/pubs/sp/800/145/final", "Google Cloud · Multi-regional deployment archetype": "https://cloud.google.com/architecture/deployment-archetypes/multiregional", "AWS Well-Architected · Cost optimization": "https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/welcome.html"}, "date": "2027-01-01"}

## Size a service for a zone loss as well as a normal day

A university runs an assignment portal. It sees little traffic most evenings and heavy uploads before deadlines. Buying enough hardware for the busiest minute leaves idle capacity most of the year. Renting capacity on demand changes procurement and operating responsibilities. It does not remove startup time, capacity limits or the need to plan for failures.

Cloud computing provides on-demand access to pooled resources with measured use. Infrastructure services expose machines, storage and networking. A managed application platform takes over more runtime operations. A finished software service moves application operation to the provider. The customer still controls important choices such as identities, data classification, configuration and recovery requirements. Read the actual service contract before assuming a backup or high-availability guarantee.

```dot
"Students" -> "One application VM"
"One application VM" -> "Local upload disk"
"Local upload disk" -> "Machine loss affects records"
```

## Place compute and durable state deliberately

A region contains multiple failure domains such as zones. Choose an eligible region based on latency, data location and service availability. Spread stateless workers across zones. `POST /submissions` authorizes the student and creates `submission(id,owner,objectKey,state,deadline)`. Store file bytes in durable object storage and commit the verified reference to a managed database. A completion check reconciles interrupted uploads. `GET /submissions/{id}` reads the authorized state and issues limited retrieval access when appropriate.

Separate object storage from worker disks so instances can be replaced. A load balancer shifts traffic away from unhealthy targets. Ensure the database, network path and storage also tolerate the intended zone failure. A redundant worker fleet behind one zonal database can still lose the entire write path. Provision minimum warm capacity for sudden deadlines and scale ahead of known examination times.

```dot
"Regional entry" -> "Zone A workers"
"Regional entry" -> "Zone B workers"
"Regional entry" -> "Zone C workers"
"Zone A workers" -> "Shared durable services"
"Zone B workers" -> "Shared durable services"
"Zone C workers" -> "Shared durable services"
```

## Worked example

Assume 900 metadata requests/s peak and a measured sustainable 100/s per worker at the latency objective. Nine workers suffice with no failures. Three equal zones of three leave six after a loss. Five per zone leave ten. A 20% operating margin raises target capacity to 1,080/s. Six per zone leave twelve workers and 1,200/s after one loss.

If 40 file uploads/s average 3 MB at peak, the object path carries 120 MB/s independently of metadata requests. Fifty thousand such uploads per day retained for 30 days require 4.5 TB before versions and backups. The program computes uniform placement for a configurable zone count and checks every combination of failed zones.

## Implementation

Save as `hld-cloud.py` and run `python hld-cloud.py` with Python 3.11 or newer.

```python
from itertools import combinations
from math import ceil

def plan(peak, rate, zones, failures, margin):
    if not 0 <= failures < zones or min(peak, rate) <= 0 or margin < 0:
        raise ValueError("invalid capacity assumptions")
    target = ceil(peak * (100 + margin) / 100)
    per_zone = ceil(target / ((zones - failures) * rate))
    fleet = [per_zone] * zones
    for lost in combinations(range(zones), failures):
        remaining = sum(n for i, n in enumerate(fleet) if i not in lost)
        assert remaining * rate >= target
    return fleet, target

for failed, reserve in [(0, 0), (1, 0), (1, 20)]:
    fleet, target = plan(900, 100, 3, failed, reserve)
    print(target, fleet, "total", sum(fleet))
try:
    plan(900, 100, 3, 3, 0)
except ValueError:
    print("no surviving zone")
```

```text
900 [3, 3, 3] total 9
900 [5, 5, 5] total 15
1080 [6, 6, 6] total 18
no surviving zone
```

## Reading the result

The progression from nine to fifteen to eighteen workers separates failure tolerance from margin. Uniform placement rounds capacity up. A nonuniform allocation may use fewer workers under a different objective but must survive loss of the largest zone. The formula costs constant time. Exhaustive validation grows with the number of possible failed sets and is suitable for a small topology.

Observe zonal load, provisioning delays, object errors, data transfer and spend by service. Restrict worker roles to required storage prefixes and database operations. Test restoring deleted records independently of replica failover. A simpler managed platform may cost more per request yet remove enough operations work to justify the difference.

## Interview questions

### Does autoscaling cover a sudden zone failure?

Only if existing headroom and available replacement capacity cover the detection and startup interval. Test that interval under representative traffic.

### Why estimate file bandwidth separately from API traffic?

Direct uploads can bypass application workers while still consuming storage throughput, network capacity and request quotas. Scaling the API alone will not increase those limits.

### What changes with a second region?

Add data replication, routing, authority transfer, regional capacity and recovery drills. Determine which operations permit stale data before accepting the additional cost.

## Revision

Map ownership, failure domains and durable state. Size for surviving capacity and measure real scaling delay before relying on elasticity.
