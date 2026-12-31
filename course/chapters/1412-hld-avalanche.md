{"id": "hld-avalanche", "p": "system", "g": "Caching", "title": "Avalanche", "level": "Advanced", "tags": ["Prevent a million healthy entries from expiring together", "Caching"], "prerequisites": "Arrival rates, cache expiry and fallback limits", "related": ["hld-stampede", "hld-capacity", "hld-faults"], "sources": {"AWS Builders’ Library · Caching challenges and strategies": "https://aws.amazon.com/builders-library/caching-challenges-and-strategies/", "Cloudflare · Probabilistic cache revalidation": "https://blog.cloudflare.com/sometimes-i-cache/", "Google SRE · Handling overload": "https://sre.google/sre-book/handling-overload/"}, "date": "2027-01-01"}

## Prevent a million healthy entries from expiring together

A release warms the entire public catalog at midnight. Every cached value gets the same ten-minute lifetime. At 00:10 large numbers of unrelated keys lose eligibility at once. The database receives a burst, responses slow down and waiting requests consume all available connections. A cache avalanche is a broad collapse of hit capacity. A whole cache outage can produce the same symptom without any TTL boundary.

A stampede on one popular item can be reduced by sharing a loader. When thousands of different keys expire, each group still needs its own load. Spread refresh times, bound aggregate source work and define which results may be stale. Measure the total demand after grouping duplicate keys.

```dot
"Batch warmup" -> {"A expires at 600" "B expires at 600" "C expires at 600"}
{"A expires at 600" "B expires at 600" "C expires at 600"} -> "Simultaneous misses"
"Simultaneous misses" -> "Source queue grows"
```

## Separate soft refresh from hard expiration

The authoritative table `guide(id,revision,body)` changes through an authenticated editor PUT. `GET /guides/{id}` can serve a previous public edition for no more than 600 seconds after a current source read. Start asynchronous refresh earlier. Spread the refresh trigger over seconds 480 through 599. Adding positive jitter to the hard lifetime would violate the freshness contract. An early refresh may fail, so keep the original deadline unchanged until a valid replacement arrives.

A background worker enforces a global refill budget. Critical reads retain reserved source capacity. Use separately scoped limits per tenant where one customer could dominate the queue. During a complete cache outage, TTL distribution cannot help. Admit only work the primary can handle, defer optional jobs and fail clearly when no eligible copy exists.

```dot
"Entry published" -> "Spread early refresh"
"Spread early refresh" -> "Bounded loader"
"Bounded loader" -> "Install fresh value"
"Bounded loader" -> "Failure"
"Failure" -> "Serve only until hard deadline"
```

## Worked example

Assume 12,000 distinct hot guides of 8 KB each, occupying 96 MB before metadata. Refreshing all within a single second creates 12,000 origin requests and 96 MB of payload. A loader that safely serves 150 guides/s needs 80 seconds to process the batch. Distributing the same jobs evenly across 120 seconds requires 100/s or 800 KB/s.

The program compares a synchronized deadline with an evenly staggered early schedule and repeats the latter with a temporary source outage. It models one refresh per guide, discrete one-second slots and a common hard deadline at the start of second 600. The evenly spaced schedule is deterministic to make the capacity argument reproducible.

## Implementation

Save as `hld-avalanche.py` and run `python hld-avalanche.py` with Python 3.11 or newer.

```python
from collections import Counter

def schedule(starts, unavailable=()):
    arrivals = Counter(starts)
    pending = peak_queue = done = 0
    for second in range(480, 600):
        pending += arrivals[second]
        capacity = 0 if second in unavailable else 150
        count = min(pending, capacity)
        done += count
        pending -= count
        peak_queue = max(peak_queue, pending)
    # Anything first requested at 600 has no early refresh time.
    late = pending + arrivals[600]
    assert done + late == len(starts)
    return max(arrivals.values()), peak_queue, late

aligned = [600] * 12000
spread = [480 + i % 120 for i in range(12000)]
print("aligned", schedule(aligned))
print("spread", schedule(spread))
print("outage", schedule(spread, range(550,580)))
assert schedule(spread) == (100,0,0)
assert schedule(spread, range(550,580))[-1] == 2000
```

```text
aligned (12000, 0, 12000)
spread (100, 0, 0)
outage (100, 3000, 2000)
```

## Reading the result

The tuple contains the maximum requested starts per second, maximum end-of-second backlog before expiry and entries without a completed refresh at the deadline. During the outage 3,000 jobs accumulate. Only 50 spare slots/s remain once service resumes, so the last twenty seconds drain 1,000. The remaining 2,000 need a fallback policy. An average of 100 jobs/s alone would have hidden that risk.

With n start times and t time slots the model uses O(n+t) time and O(t) counters. Real jitter is uneven and key sizes differ. Budget bytes, active work and downstream connections in addition to job counts. Track simultaneous expirations, pending refresh age, remaining hard lifetime and origin queue depth. Test a cold restart and a complete cache failure separately.

## Interview questions

### Why not extend every TTL when refresh fails?

That can serve information beyond the promised bound and conceal a prolonged outage. Define an explicit stale allowance for suitable public data and never silently extend stricter freshness requirements.

### How can autoscaling make the burst worse?

New replicas start with empty private caches and can each initiate warmup. Coordinate batch schedules, reserve source capacity and stagger deployment before adding more consumers of the overloaded database.

### When does early refresh waste work?

A large cold catalog may contain entries never requested again. Restrict scheduled refresh to demonstrably hot objects, or trigger a probabilistic early refresh on reads and let unused entries expire.

## Revision

Spread work before the hard deadline, preserve a source budget and compute how much backlog can actually drain after a disruption.
