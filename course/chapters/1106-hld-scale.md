{"id": "hld-scale", "p": "system", "g": "Fundamentals", "title": "Scaling horizontally and vertically", "level": "Intermediate", "tags": ["Choose a larger machine or more machines from measurements", "Fundamentals"], "prerequisites": "Rates, utilization and shared state", "related": ["hld-mono", "hld-distributed"], "sources": {"Autoscaling Guidance - Azure Architecture Center | Microsoft Learn": "https://learn.microsoft.com/en-us/azure/architecture/best-practices/auto-scaling", "Google SRE · Handling overload": "https://sre.google/sre-book/handling-overload/", "Donne Martin · System Design Primer": "https://github.com/donnemartin/system-design-primer"}, "date": "2026-12-31"}

## Choose a larger machine or more machines from measurements

A thumbnail service misses its latency target during afternoon uploads. One option is to replace a four-core host with a sixteen-core host. This is vertical scaling. Another is to distribute work across several smaller machines. This is horizontal scaling. Core counts alone cannot decide between them. A single image may exceed the memory available on a small node, while thousands of independent images may distribute almost perfectly.

Define the product first. `POST /images` accepts metadata for an uploaded object and returns a job ID. `GET /jobs/{id}` returns status and an authorized output reference. Store `job(owner,id,input_version,recipe,state,result)` with a uniqueness constraint on the owner, input version and transformation recipe. The output identity must refer to one immutable input. A retry can then recognize an already completed transformation.

```dot
"Uploads" -> "One larger worker"
"One larger worker" -> "Objects"
"One larger worker" -> "Job records"
```

## Identify what can move

Move input files out of local disks before adding workers. A queue can now send an eligible job to any machine. A worker claims a lease, fetches the object, writes a versioned result and conditionally marks the job complete. Reclaim expired leases. A stale worker must never overwrite a newer result. Release a lease only after committing the result reference. Check tenant ownership before returning object access.

Horizontal scaling introduces coordination, connection pools and extra traffic. Vertical scaling preserves locality and avoids distributing large working sets but has a hardware ceiling and a larger outage impact per host. Use measured safe throughput at the required latency. Headline benchmark maximums often have unacceptable queueing.

```dot
"API" -> "Durable jobs"
"Durable jobs" -> {"Worker 1" "Worker 2" "Worker 3"}
"Worker 1" -> "Shared storage"
"Worker 2" -> "Shared storage"
"Worker 3" -> "Shared storage"
```

## Worked example

Suppose arrivals peak at 270 jobs/s. A small host sustains 80 jobs/s and costs two hypothetical units per hour. A large host sustains 210 and costs five. Reserve enough capacity for one host to disappear. Small hosts need four survivors plus one spare. Large hosts need two survivors plus one spare. Both options depend on shared storage capped at 350 jobs/s.

Each input averages 1 MB and each output 100 KB. Peak worker traffic is 297 MB/s across both directions combined. At an average of 40 jobs/s, keeping outputs for 24 hours needs 345.6 GB. Input retention is separate. The program distinguishes a host shortage from a storage ceiling.

## Implementation

Save as `hld-scale.py` and run `python hld-scale.py` with Python 3.11 or newer.

```python
from math import ceil

def size(peak, rate, price, shared, failures=1):
    if peak <= 0 or rate <= 0 or failures < 0:
        raise ValueError("invalid capacity")
    if shared < peak:
        return None
    count = ceil(peak / rate) + failures
    survivor_rate = min(shared, (count - failures) * rate)
    assert survivor_rate >= peak
    assert min(shared, (count - failures - 1) * rate) < peak
    return count, count * price, survivor_rate

for label, rate, price in [("small", 80, 2), ("large", 210, 5)]:
    print(label, size(270, rate, price, 350))
    print("storage constrained", size(270, rate, price, 240))
assert size(160, 80, 2, 350) == (3, 6, 160)
print("bytes per second", 270 * (1_000_000 + 100_000))
```

```text
small (5, 10, 320)
storage constrained None
large (3, 15, 350)
storage constrained None
bytes per second 297000000
```

## Reading the result

The first tuple gives host count, hourly cost and throughput after one loss. Five small hosts cost ten units and retain 320 jobs/s. Three large hosts cost fifteen and share a 350 job/s ceiling. A 240 job/s storage limit makes both plans infeasible. The constant-time calculation assumes independent jobs and linear worker scaling up to the shared cap. It omits transfer fees and startup time.

Monitor oldest job age, memory per transformation, storage errors and queue depth per healthy worker. Starting a new host takes time. Prewarm capacity before a known burst. Use a cooldown for scale-in and drain claimed work gracefully. If a host needs two minutes to start and demand exceeds current capacity by 50 jobs/s, expect 6,000 queued jobs before it helps.

## Interview questions

### Why reserve a spare if machines can start automatically?

A failure removes capacity immediately. Startup delay and cold caches can exceed the response budget. The reserve absorbs work during recovery.

### When does vertical scaling win?

A large in-memory model or transformation may not fit any small host. A larger worker can also improve single-job latency where splitting the job would add excessive coordination.

### How would you test linear scaling?

Replay the same input mix at one, two and four hosts. Record completed jobs within the latency target, storage throughput and per-host resource use. If throughput flattens while disk wait rises, investigate storage before adding hosts.

## Revision

Price the smallest feasible deployment after failure, measure a shared ceiling and include startup delay in the decision.
