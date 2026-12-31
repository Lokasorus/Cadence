{"id": "hld-throughput", "p": "system", "g": "Fundamentals", "title": "Throughput", "level": "Intermediate", "tags": ["Count finished exports when requests arrive faster than workers can run", "Fundamentals"], "prerequisites": "Queues, worker pools and units of work", "related": ["hld-latency", "hld-scale"], "sources": {"Google SRE · Handling overload": "https://sre.google/sre-book/handling-overload/", "Google SRE · Addressing cascading failures": "https://sre.google/sre-book/addressing-cascading-failures/", "Google SRE · Monitoring distributed systems": "https://sre.google/sre-book/monitoring-distributed-systems/"}, "date": "2026-12-31"}

## Count finished exports when requests arrive faster than workers can run

A dashboard proudly reports 500 accepted export requests per second. Customers still wait longer every minute. The front end counts successful submissions while the business cares about completed files. Throughput is completed work per unit time at a specified boundary. Distinguish offered requests, admitted jobs, processing attempts and unique successful exports. Retries can inflate processing attempts while useful throughput falls.

Suppose an export passes through extraction, rendering and storage. If these stages can sustain 500, 300 and 450 jobs/s respectively, the best steady completion rate is at most 300 jobs/s. Faster extraction alone produces more waiting work. When one stage emits several items per input, convert every capacity back to the same original unit before taking the minimum.

## Choose the queue policy

`POST /exports` creates `export(owner,id,query_version,status,object_key)` and a pending job transactionally. `GET /exports/{id}` returns progress or an authorized download reference. Workers read a stable query snapshot and commit the final file reference once. A separate attempt ID helps diagnose retries without counting multiple logical completions.

```dot
"500 offered per second" -> "Extract 500/s"
"Extract 500/s" -> "Render 300/s"
"Render 300/s" -> "Store 450/s"
```

Place a bounded queue ahead of the scarce resource. If a request cannot be durably accepted, return a busy response before promising a job. A producer might retry later with the original operation key. Increase renderer capacity only after verifying that the storage stage can absorb the additional output. Limit work per tenant so a large batch cannot indefinitely delay interactive exports.

```dot
"Admission control" -> "Bounded queue"
"Bounded queue" -> {"Render pool A" "Render pool B"}
"Render pool A" -> "Storage limit"
"Render pool B" -> "Storage limit"
"Storage limit" -> "Completed jobs"
```

## Worked example

During a 20-second peak at 500 jobs/s, a renderer completing 300 jobs/s accumulates 4,000 jobs without a queue limit. Allow only 2,000 waiting jobs and immediately reject the excess. Then arrivals fall to 200/s. Spare capacity is 100/s so the backlog requires 20 seconds to drain. A 100 KB file implies 30 MB/s of output while busy. At a daily average of 30 successful exports/s, one day of file retention needs 259.2 GB.

The fixture groups work into one-second intervals. New arrivals can use free service slots immediately. The queue limit applies to unfinished jobs carried into the next interval.

## Implementation

Save as `hld-throughput.py` and run `python hld-throughput.py` with Python 3.11 or newer.

```python
def replay(arrivals, capacity, limit):
    queue = done = refused = offered = 0
    for second, incoming in enumerate(arrivals, 1):
        if incoming < 0:
            raise ValueError("invalid arrivals")
        offered += incoming
        available = queue + incoming
        completed = min(capacity, available)
        waiting = available - completed
        done += completed
        refused += max(0, waiting - limit)
        queue = min(limit, waiting)
        assert offered == done + refused + queue
        if second in (10, 20, 30, 40):
            print(second, queue, done, refused)
    return done, refused, queue

traffic = [500] * 20 + [200] * 20
assert replay(traffic, 300, 2000) == (12000, 2000, 0)
assert replay([0, 8], 5, 0) == (5, 3, 0)
```

```text
10 2000 3000 0
20 2000 6000 2000
30 1000 9000 2000
40 0 12000 2000
```

## Reading the result

At second ten the queue reaches its limit. From then until second twenty each additional second rejects 200. At second forty all 12,000 admitted jobs have completed. Total offered work was 14,000. The conservation check catches lost work and accidental double counting. This model has deterministic capacity and no in-flight jobs crossing interval boundaries. A real count also needs active, cancelled and terminally failed jobs.

The replay costs O(t) time over t intervals and constant extra space. Track queue age alongside depth. A stable count can hide starvation of one customer. During recovery reclaim jobs whose leases expired, deduplicate final output and watch completion rate after retries. If a stable system completes 300 jobs/s with an average time in the system of two seconds, expect about 600 jobs present on average. Avoid applying that steady-state relationship blindly to a growing queue.

## Interview questions

### Why might a larger queue hurt customers?

It absorbs bursts but cannot increase service capacity. When overload persists it extends waiting time and may accept jobs whose deadline is already impossible.

### How do retries affect the throughput calculation?

Count each unique successful job once and record attempts separately. If each successful job requires two rendering attempts on average, 300 attempt slots per second yield at most 150 successful jobs per second under that mix.

### Would a second identical rendering pool double final output?

The combined 600 jobs/s of rendering meets a storage stage limited to 450. Extraction tops out at 500. The upper bound becomes 450 before coordination, failures and workload skew.

## Revision

Name the completed unit, measure every stage in those units and account for every arrival as completed, rejected or still outstanding.
