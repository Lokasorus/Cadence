{"id": "hld-scalability", "p": "system", "g": "Fundamentals", "title": "Scalability", "level": "Intermediate", "tags": ["Find the point where a larger fleet stops helping", "Fundamentals"], "prerequisites": "Requests per second, ratios and resource limits", "related": ["hld-scale", "hld-micro"], "sources": {"Autoscaling Guidance - Azure Architecture Center | Microsoft Learn": "https://learn.microsoft.com/en-us/azure/architecture/best-practices/auto-scaling", "Google SRE · Handling overload": "https://sre.google/sre-book/handling-overload/", "The USE Method": "https://www.brendangregg.com/usemethod.html"}, "date": "2026-12-31"}

## Find the point where a larger fleet stops helping

A search API returns results in 80 ms with one client. That tells us very little about how it performs with ten thousand clients. Scalability describes how useful capacity changes as workload and resources grow. A fast implementation can scale poorly when each request needs an exclusive lock. A slower implementation can scale well if most requests run independently.

For a hypothetical course catalog, count successful searches per second while p95 stays below 200 ms and errors stay under 1%. Hold the query mix and index snapshot fixed during a comparison. Tests using only one repeated query mostly measure cache reuse. Include rare queries, common prefixes and a few large subjects.

## Locate the shared work

`GET /search?q=…` looks up public course IDs in an inverted index and loads summaries. `PUT /courses/{id}` updates the authoritative course and emits a versioned indexing event. Store `course(id,version,title,visibility)` and `posting(term,course_id,version)`. A single index lock initially serializes all updates and delays readers. Adding more API processes can increase the number waiting on that lock.

```dot
"API 1" -> "Index lock"
"API 2" -> "Index lock"
"Index lock" -> "One index"
```

Publish immutable index generations and let readers keep the previous snapshot until the new one is ready. Replicate popular partitions, route searches by subject when possible and track the oldest unindexed edit. Search can tolerate a short indexing delay. Permission revocations require a live visibility check before returning private content. Rebuild a corrupt generation from authoritative rows and replay later changes.

```dot
"Search router" -> {"Subject A" "Subject B"}
"Subject A" -> {"A copy 1" "A copy 2"}
"Subject B" -> "B copy"
"Versioned edits" -> "Snapshot builder"
"Snapshot builder" -> {"Subject A" "Subject B"}
```

## Worked example

Assume a peak demand of 3,000 queries/s, 6 KB responses and 500,000 courses with 8 KB of index data each. This needs 18 MB/s of response payload and about 4 GB per full index copy. A rebuild with both old and new generations resident can double index space temporarily.

Suppose the measured safe rates for one, two, four and eight API workers are 600, 1,120, 1,900 and 2,400 queries/s. Speedup divides capacity by the single-worker baseline. Efficiency divides speedup by worker count. For eight workers the speedup is four and efficiency is 50%. The following program also models an improved index and checks both latency and error thresholds.

## Implementation

Save as `hld-scalability.py` and run `python hld-scalability.py` with Python 3.11 or newer.

```python
from collections import defaultdict

# workers, offered queries/s, p95 milliseconds, failed requests per 1000
runs = [(1,600,180,3),(2,1120,190,5),(4,1900,188,4),
        (8,2400,195,5),(8,3000,340,16),(8,2600,195,12)]
safe = defaultdict(int)
for workers, rate, p95, failures in runs:
    if p95 < 200 and failures < 10:
        safe[workers] = max(safe[workers], rate)

for n in sorted(safe):
    speedup = safe[n] / safe[1]
    print(n, safe[n], round(speedup, 2), round(100 * speedup / n, 1))
assert safe[8] == 2400

def forecast(workers, api_rate, index_limit):
    return min(workers * api_rate, index_limit)

print("current ceiling", forecast(16, 600, 2400))
print("candidate ceiling", forecast(8, 600, 3600))
assert forecast(4, 600, 3600) < 3000
```

```text
1 600 1.0 100.0
2 1120 1.87 93.3
4 1900 3.17 79.2
8 2400 4.0 50.0
current ceiling 2400
candidate ceiling 3600
```

## Reading the result

The eight-worker run at 2,600 passes the latency test but fails the error threshold. The program retains the best qualifying observation at each size. It uses offered load as the capacity label. For useful completion rate also subtract failures. Computing the summary is linear in runs plus sorting distinct fleet sizes.

The forecast is an upper bound under independent worker capacity and a hypothesized shared limit. The observations alone do not identify the index as the cause. Measure lock wait, CPU, network saturation and queueing under the same load. A 3,600 ceiling merely makes the next test worthwhile. Confirm it with an experiment and a failure drill before promising 3,000.

## Interview questions

### Why can efficiency fall as throughput rises?

Extra workers add useful work and coordination cost. Total capacity rises if useful work wins, yet capacity per worker falls whenever growth is sublinear.

### Does doubling the index partitions always double throughput?

A popular subject can dominate one partition. Queries spanning every partition also introduce fan-out and merging. Inspect per-partition traffic and time spent waiting for the slowest response.

### How would you keep the benchmark honest during overload?

Schedule arrivals independently of server completion, record offered and finished requests, include timeouts and run long enough to reveal growing queues. A caller waiting for each response before sending another can conceal overload.

## Revision

Fix the workload and acceptance criteria, measure scaling efficiency and use shared-resource observations to choose the next experiment.
