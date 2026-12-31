{"id": "hld-metrics", "p": "system", "g": "Fundamentals", "title": "Performance metrics", "level": "Intermediate", "tags": ["Diagnose a slow API from traffic, errors, latency and saturation", "Fundamentals"], "prerequisites": "Percentiles, rates and aggregate counters", "related": ["hld-latency", "hld-throughput"], "sources": {"Google SRE · Monitoring distributed systems": "https://sre.google/sre-book/monitoring-distributed-systems/", "The USE Method": "https://www.brendangregg.com/usemethod.html", "Google SRE Workbook · Implementing SLOs": "https://sre.google/workbook/implementing-slos/"}, "date": "2026-12-31"}

## Diagnose a slow API from traffic, errors, latency and saturation

A student says the search page freezes. One dashboard shows 40% average CPU and another shows a healthy median. Neither observation rules out a full database connection pool, one overloaded shard or a tail of slow requests. Good instrumentation starts from a symptom that a user can describe and makes the next diagnostic question answerable.

Watch traffic, errors, latency and saturation together. Traffic reveals demand. Errors count outcomes that violate the contract. Latency measures elapsed time for a defined operation. Saturation describes how close a resource is to its limit, often through time spent waiting. Distinguish utilization from queued work. A resource can be completely busy without a queue, then accumulate substantial waits after a small demand increase.

## Design the measurement path

`GET /search` reads a versioned public index. `PUT /courses/{id}` commits an authorized edit and queues indexing. The edit can return quickly while search results grow stale. Add an index-age measure to the HTTP indicators. A log of isolated durations cannot show how much eligible traffic was slow without an accurate denominator.

```dot
"API" -> "Request logs"
"Request logs" -> "Average duration"
"Database" -> "Average CPU"
```

Record `window(route,region,start,attempts,failed,slow_success,pool_wait_ms)`. Each successful request taking over 300 ms contributes to slow_success. A failed request contributes only to failed, avoiding overlap. The collector sums compatible windows across replicas. Histograms support more thresholds. A trace ID connects one slow example to its database span. Keep student identities, search text and raw URLs out of metric labels to protect privacy and bound the number of time series.

```dot
"API replicas" -> "Route counters"
"API replicas" -> "Sampled traces"
"Database pool" -> "Wait histogram"
"Route counters" -> "Window report"
"Wait histogram" -> "Window report"
"Window report" -> "Inspect a trace"
```

## Worked example

During one minute a busy replica sees 5,400 attempts with 54 failures. A small replica sees 600 with 60 failures. Averaging 1% and 10% gives 5.5%, yet only 114 of 6,000 attempts failed. The correct fleet fraction is 1.9%. Another 186 successes miss the latency goal. Exactly 95% of all attempts are fast successes.

Assume the busiest second has 250 requests with 6 KB responses, requiring 1.5 MB/s. At 100 requests/s on average, keeping a 1 KB trace per request would generate 8.64 GB daily. Sampling 1% uniformly reduces expected trace volume to 86.4 MB/day. Preserve unsampled outcome counters even when traces are sampled.

## Implementation

Save as `hld-metrics.py` and run `python hld-metrics.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Window:
    attempts: int
    failed: int
    slow_success: int
    pool_wait_ms: int

def summarize(windows):
    total = errors = slow = wait = 0
    for w in windows:
        if min(w.attempts, w.failed, w.slow_success, w.pool_wait_ms) < 0:
            raise ValueError("negative counter")
        if w.failed + w.slow_success > w.attempts:
            raise ValueError("incompatible counts")
        total += w.attempts
        errors += w.failed
        slow += w.slow_success
        wait += w.pool_wait_ms
    if total == 0:
        return None
    return total / 60, errors / total, (total-errors-slow) / total, wait / total

a = Window(5400, 54, 126, 5400)
b = Window(600, 60, 60, 54600)
print(summarize([a, b]))
print("B wait per attempt", summarize([b])[-1])
assert summarize([]) is None
assert summarize([a, b])[2] == 0.95
```

```text
(100.0, 0.019, 0.95, 10.0)
B wait per attempt 91.0
```

## Reading the result

The output gives requests per second, failure fraction, fast-success fraction and average connection wait per attempt. Fleet wait is 10 ms but B averages 91 ms. This points to an investigation. Compare connection usage, query times and routing skew on B. A high wait can be an effect of slow queries rather than a pool configuration error. Increasing every pool might overload the database.

Summation costs O(w) over w windows with constant extra space. Process nonoverlapping intervals and handle counter resets before aggregation. Detect a missing reporter independently of a valid zero-traffic window. During partial telemetry failure preserve local bounded buffers and avoid blocking requests on the monitoring backend.

## Interview questions

### Why separate successful and failed latency?

Quick failures can make aggregate latency look better during an outage. Keep success latency and failure counts visible, plus a combined fast-success indicator for the user promise.

### How can you find the resource responsible?

Check utilization, saturation and errors for each candidate resource. Compare healthy and unhealthy instances, then inspect traces around the onset to test whether the suspected wait precedes the slowdown.

### What can biased trace sampling distort?

Retaining every error and few successes is useful for diagnosis but overstates the failure fraction in sampled data. Compute rates from complete counters or use a sampling design with known inclusion probabilities.

## Revision

Measure the user's outcome, aggregate counts before division and use resource signals and traces to test a specific explanation.
