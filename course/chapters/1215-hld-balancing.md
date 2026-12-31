{"id": "hld-balancing", "p": "system", "g": "Communication", "title": "Balancing algorithms", "level": "Intermediate", "tags": ["Compare routing rules on the same uneven requests", "Communication"], "prerequisites": "Worker queues, service time and basic statistics", "related": ["hld-balancer", "hld-throughput"], "sources": {"Using nginx as HTTP load balancer": "https://nginx.org/en/docs/http/load_balancing.html", "Google SRE - Boost Efficacy with Network Load Balancer": "https://sre.google/sre-book/load-balancing-datacenter/", "Google SRE · Monitoring distributed systems": "https://sre.google/sre-book/monitoring-distributed-systems/"}, "date": "2026-12-31"}

## Compare routing rules on the same uneven requests

Two identical workers handle document conversions. Small jobs take one time unit and a scanned book takes ten. Round robin sends alternating requests to each worker. That sounds fair until every other arrival happens to be a book. The two workers receive equal counts but one has ten times the work. A balancing policy needs a signal that approximates the actual cost.

Round robin cycles through eligible backends. Weighted round robin gives faster nodes a larger share when relative capacity is stable. Least connections chooses the backend with fewer active connections. It can help with uneven durations but a multiplexed connection can carry many requests. Least outstanding requests counts jobs instead. A cost-aware scheduler estimates queued work from job size, duration history or another observable feature.

```dot
"Alternating arrivals" -> "Round robin"
"Round robin" -> "A gets 10 + 10 + 10"
"Round robin" -> "B gets 1 + 1 + 1"
```

## Decide what information is available

An authenticated `POST /conversions` records `job(owner,id,pages,format,state)`. A dispatcher observes the page count and format, estimates work and assigns an eligible worker. It records the assignment under a lease. `GET /conversions/{id}` returns the last committed state. Reassignment after a worker failure must preserve output identity. Never rely on an unchecked client-supplied cost to grant priority.

Maintaining an exact global minimum becomes expensive when many dispatchers operate independently. Sampling two healthy candidates and choosing the less loaded one reduces the number of observations. This heuristic can still make poor choices when signals lag or when many dispatchers react to the same snapshot. Measure both queue age and completion latency by job size.

```dot
"Incoming job" -> "Estimate work"
"Estimate work" -> {"A pending 10" "B pending 1"}
"A pending 10" -> "Compare queued time"
"B pending 1" -> "Compare queued time"
"Compare queued time" -> "Assign to B"
```

## Worked example

Six simultaneous jobs have true durations 10, 1, 10, 1, 10 and 1. Each worker processes its queue serially. The makespan is the time until every job finishes. With round robin, A ends at 30 and B at 3. With accurate cost estimates the next job goes to the worker with less predicted remaining work. Repeat with all estimates set to one to isolate the effect of prediction quality.

At 60 job submissions/s with 2 MB uploads, input storage ingests 120 MB/s at peak. Keeping 100,000 originals needs 200 GB. Store objects separately so the dispatcher moves small references. Routing improvements will not fix an exhausted object storage link.

## Implementation

Save as `hld-balancing.py` and run `python hld-balancing.py` with Python 3.11 or newer.

```python
def dispatch(actual, predicted, mode):
    if len(actual) != len(predicted):
        raise ValueError("missing estimates")
    loads = [0, 0]
    estimates = [0, 0]
    owners = []
    ends = []
    for i, (cost, guess) in enumerate(zip(actual, predicted)):
        if mode == "round":
            choice = i % 2
        else:
            choice = min(range(2), key=lambda n:(estimates[n], n))
        loads[choice] += cost
        estimates[choice] += guess
        owners.append("AB"[choice])
        ends.append(loads[choice])
    return "".join(owners), loads, max(loads), sum(ends)

jobs = [10,1,10,1,10,1]
rr = dispatch(jobs, jobs, "round")
aware = dispatch(jobs, jobs, "estimate")
flat = dispatch(jobs, [1]*len(jobs), "estimate")
print(rr)
print(aware)
print(flat)
assert flat == rr and aware[2] < rr[2]
assert sum(aware[1]) == sum(jobs)
```

```text
('ABABAB', [30, 3], 30, 66)
('ABBAAB', [21, 12], 21, 66)
('ABABAB', [30, 3], 30, 66)
```

## Reading the result

The strings record assignments, followed by actual work per worker, makespan and sum of completion times. Dividing the last quantity by six gives mean completion time for this simultaneous batch. Better estimates reduce makespan from 30 to 21 here, yet both policies finish at a mean of 11 time units. Optimizing the last finish and optimizing the average are different objectives. The constant estimates produce the same assignments as round robin. The comparison uses an idealized predictor for an upper-quality example. An actual dispatcher cannot know future duration precisely.

For n jobs and m workers a linear minimum scan costs O(nm), while cycling costs O(n). A heap can reduce minimum updates to O(log m) per assignment with suitable handles. Live arrivals require subtracting completed work and handling stale estimates. Avoid sending an entire recovery surge to a newly healthy worker with an empty queue. Ramp its share while it warms.

## Interview questions

### Is an equal request count evidence of fairness?

Only if request costs and backend capacities are comparable. Examine work per node, slowdowns by tenant and the delay experienced by small jobs behind large ones.

### When does affinity matter?

A key routed repeatedly to one worker may reuse cached state. That benefit can be outweighed by a hot key. Measure hit rate and skew and keep durable state recoverable if the preferred worker disappears.

### How would you test a new balancing rule safely?

Replay the same arrivals with estimated and actual costs separated. Compare tail completion, throughput, queue age and failure behavior. Then shift a small fraction of comparable traffic to the new rule and monitor saturation before expansion.

## Revision

Choose a load signal that tracks cost, account for stale information and compare algorithms under identical arrivals.
