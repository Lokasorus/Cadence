{"id": "hld-availability", "p": "system", "g": "Fundamentals", "title": "Availability", "level": "Intermediate", "tags": ["Measure whether students can actually submit an assignment", "Fundamentals"], "prerequisites": "Percentages, time windows and service dependencies", "related": ["hld-distributed", "hld-scale"], "sources": {"Google SRE · Embracing risk": "https://sre.google/sre-book/embracing-risk/", "Google SRE · Service level objectives": "https://sre.google/sre-book/service-level-objectives/", "Reliability - AWS Well-Architected Framework": "https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/welcome.html"}, "date": "2026-12-31"}

## Measure whether students can actually submit an assignment

A submission portal fails for five minutes just before a deadline. The rest of the month it stays healthy. A dashboard based on elapsed time can look excellent while thousands of students fail to submit. Before estimating availability, define the operation people depend on and choose which attempts belong in the denominator.

For this hypothetical portal a valid attempt is an authenticated, permitted upload within the announced size limit. A good attempt obtains a durable submission receipt within two seconds. A client-side timeout counts as bad even if the server later commits. Record an operation ID so another dashboard can group multiple tries into the eventual student outcome. Exclude malformed requests consistently and audit exclusions.

## Model dependencies on the critical path

The first version requires a successful upload, metadata commit and immediate mail confirmation. Any mail outage breaks the entire operation. Move confirmation off the critical path if the receipt itself meets the promise. `POST /submissions` stores a versioned object and a unique `receipt(student,assignment,attempt,object_version)`. `GET /receipts/{attempt}` lets the owner recover a missing reply. A cleanup process can remove orphan uploads only after checking for committed references.

```dot
"Upload" -> "Store object" -> "Commit receipt"
"Commit receipt" -> "Send email" -> "Return success"
```

The improved path has two application zones and a durable store. Commit a mail obligation alongside the receipt. A separate worker handles notification retries. Restrict object access by owner and assignment. Switching zones is safe only if the remaining service has capacity and can reach the authoritative receipt store.

```dot
"Upload router" -> {"Zone A" "Zone B"}
"Zone A" -> "Durable receipt"
"Zone B" -> "Durable receipt"
"Durable receipt" -> "Return to student"
"Durable receipt" -> "Async mail"
```

## Worked example

Assume 100,000 submissions per day and 1 MB per upload. Thirty days require about 3 TB of primary object payload. A deadline peak of 250 uploads/s requires 250 MB/s of ingress before replication. A five-minute failure at that rate can affect 75,000 attempts. At only two attempts/s it affects 600.

Use a 30-day month with three million eligible requests. A time target of 99.9% allows 43.2 unavailable minutes. A request target of 99.9% allows 3,000 bad attempts. Treat these as different objectives. The program computes both and estimates availability under an explicit independence assumption.

## Implementation

Save as `hld-availability.py` and run `python hld-availability.py` with Python 3.11 or newer.

```python
from decimal import Decimal as D

seconds = 30 * 86400
requests = 3_000_000
target = D("0.999")
print("minutes allowed", seconds * (1-target) / 60)
print("attempts allowed", int(requests * (1-target)))
for rate in (2, 250):
    failed = rate * 300
    time_good = 1 - D(300) / seconds
    request_good = 1 - D(failed) / requests
    print(rate, failed, time_good >= target, request_good >= target)

zone = D("0.99")
store = D("0.999")
mail = D("0.98")
pair = 1 - (1-zone)**2
print("with mail", pair * store * mail)
print("receipt only", pair * store)
assert pair * store < target
```

```text
minutes allowed 43.200
attempts allowed 3000
2 600 True True
250 75000 True False
with mail 0.978922098
receipt only 0.9989001
```

## Reading the result

The time objective passes in both scenarios. The request objective fails during the deadline burst. Two independently failing zones each at 99% give 99.99% for at least one working zone under perfect routing and adequate survivor capacity. Multiplying by a 99.9% shared store yields 99.89001%, already below the target. Removing mail helps but cannot eliminate the shared limit.

The arithmetic is constant time per scenario. Real monitoring aggregates outcomes across millions of attempts. Combine counts before division and distinguish missing telemetry from zero failures. Correlated outages, shared identity dependencies and routing delays invalidate simple independence estimates. Run probes from outside the application and compare them with actual receipt outcomes. Keep a tested deadline extension process for unresolved incidents.

## Interview questions

### Why might healthy machines accompany a failed service?

A router, shared database or authorization service can prevent valid requests from succeeding while every process reports itself alive. Probe the complete user journey.

### Should a successful retry erase an initial timeout?

Preserve the original attempt in an attempt-based indicator. Also publish eventual completion per operation. Combining them hides either retry cost or final impact.

### Can another replica overcome a weaker shared dependency?

All successful requests still require that dependency. Improve its availability, remove it from the critical path or define a safe degraded operation that genuinely satisfies the product promise.

## Revision

Define good outcomes and eligible traffic. Compute the correct budget and identify shared failure paths before counting replicas.
