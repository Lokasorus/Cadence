{"id": "hld-latency", "p": "system", "g": "Fundamentals", "title": "Latency", "level": "Intermediate", "tags": ["Trace the critical path through a page request", "Fundamentals"], "prerequisites": "Percentiles and parallel execution", "related": ["hld-faults", "hld-client"], "sources": {"Google SRE · Monitoring distributed systems": "https://sre.google/sre-book/monitoring-distributed-systems/", "Google SRE · Service level objectives": "https://sre.google/sre-book/service-level-objectives/", "Timeouts, retries, and backoff with jitter | AWS Builder Center": "https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/"}, "date": "2026-12-31"}

## Trace the critical path through a page request

A dashboard loads a profile in 40 ms, deadlines in 70 ms and a schedule in 90 ms. An engineer adds those durations and concludes the server spends 200 ms fetching data. That is correct only if the calls run sequentially. If they start together and all three are required, the longest branch determines when assembly can begin.

Latency is elapsed time between defined events. A server timer might start after a request leaves the admission queue. A browser measures connection setup, transit, server work, download and often rendering. Specify whether the goal is first byte, complete response or useful display. An optimization that improves one boundary may barely move another.

## Identify real dependencies

`GET /dashboard` authenticates the caller, then reads `profile(owner,version)`, `deadline(owner,due)` and `schedule(owner,day)`. An edit to `PUT /schedule/{day}` commits before returning the new version. The dashboard can fetch all three after authorization because none needs a value from another branch. If deadlines require a time zone obtained from the profile, that dependency must stay sequential or be moved into a validated request context.

```dot
"Auth" -> "Profile" -> "Deadlines" -> "Schedule" -> "Assemble"
```

Run independent reads concurrently within a common deadline. Bound connection pools because parallel execution increases instantaneous demand. Cancel unnecessary work if the request expires. Keep private responses scoped to the authenticated owner and record trace IDs rather than user data. A stale replica might be faster, but after an edit ensure the schedule meets the client's minimum version.

```dot
"Auth" -> {"Profile" "Deadlines" "Schedule"}
"Profile" -> "Assemble"
"Deadlines" -> "Assemble"
"Schedule" -> "Assemble"
"Assemble" -> "Response"
```

## Worked example

Assume 20 ms of queueing, 10 ms for authorization, 15 ms for assembly and 35 ms for transport. These total 80 ms. The serial request takes 280 ms. The parallel version takes 170 ms if all fetches start together and resource contention stays unchanged.

At 600 dashboard requests/s each branch also receives 600 calls/s. A 20 KB response consumes 12 MB/s of payload and a 2 KB projection per million users needs 2 GB. A branch slowed to 400 ms can dominate the user experience even if the other two return instantly. The program computes percentiles from complete traces using the nearest-rank convention.

## Implementation

Save as `hld-latency.py` and run `python hld-latency.py` with Python 3.11 or newer.

```python
from math import ceil

def percentile(values, fraction):
    if not values or not 0 < fraction <= 1:
        raise ValueError("invalid percentile")
    return sorted(values)[ceil(fraction * len(values)) - 1]

traces = [(40,70,90)] * 94 + [(400,70,90)] * 3 + [(40,420,90)] * 3
serial = [80 + sum(t) for t in traces]
parallel = [80 + max(t) for t in traces]

for label, values in (("serial",serial), ("parallel",parallel)):
    print(label, [percentile(values,p) for p in (0.5,0.95,0.99)])

individual = [percentile(column,0.95) for column in zip(*traces)]
print("branch p95", individual)
assert 80 + max(individual) < percentile(parallel,0.95)
assert all(a <= b for a,b in zip(parallel,serial))
```

```text
serial [280, 630, 640]
parallel [170, 480, 500]
branch p95 [40, 70, 90]
```

## Reading the result

Each of the first two branches is slow on only three requests. Their slow periods affect different requests, so six dashboards are slow. The 95th sorted dashboard lands in that slow group. Taking the maximum of branch p95 values misses this effect. Reconstruct the elapsed time for each request first, then summarize those times.

The sample sorts n observations for O(n log n) time and O(n) memory per percentile calculation. A monitoring service can aggregate compatible histogram buckets and estimate quantiles with resolution determined by bucket boundaries. Capture timeout rates as well. Dropping timed-out requests from a latency report can make a worsening incident appear faster.

## Interview questions

### Why can faster database queries leave page latency unchanged?

The optimized query may finish well before the critical path. Trace the complete request including queueing, transit and assembly to see which segment gates completion.

### How do you combine two servers' p99 values?

The percentile values and request counts do not reveal the full distributions. Merge raw observations or compatible bucket counts and compute a fleet percentile from the combined distribution.

### Would you always parallelize three reads?

Parallelism improves the ideal critical path but can overwhelm a small connection pool. Compare queue time, error rate and tail latency at peak load. Consider a precomputed projection if the same join dominates repeated reads.

## Revision

Define the timing boundary, follow dependencies and compute tail latency from complete request observations.
