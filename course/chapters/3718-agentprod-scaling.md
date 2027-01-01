{"id": "agentprod-scaling", "p": "ai", "g": "Agentic AI", "title": "Deployment and scaling", "level": "Advanced", "tags": ["Scale worker capacity against backlog and downstream limits", "Production"], "prerequisites": "Queueing, worker concurrency and downstream quotas", "related": ["mcp-production", "agentprod-limits", "ai-deploy"], "sources": {"Kubernetes · Horizontal pod autoscaling": "https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/", "AWS · Timeouts, retries, and backoff with jitter": "https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/", "Python · Async queues": "https://docs.python.org/3/library/asyncio-queue.html"}, "date": "2027-01-01", "module": "Production"}

## Scale worker capacity against backlog and downstream limits

An agent service accepts requests quickly but completes them through workers that wait for tools and model responses. CPU utilization may stay low even while the queue grows. A useful scaling signal reflects unfinished work and how quickly the system must clear it.

Let incoming demand be a jobs per second, backlog be B jobs and the desired drain window be T seconds. A worker replica handles c concurrent jobs with mean service time s seconds. At a target utilization u below one, a first estimate of replica count is

```math
N=\left\lceil \frac{(a+B/T)s}{cu} \right\rceil
```

This fluid estimate assumes stationary workload and interchangeable workers. Include retries in observed service demand. A large spread in job sizes, cold starts or a shared model quota can make the estimate optimistic.

## Check capacity outside the worker pool

If every job needs two model calls and the provider allows twenty calls per second, ten completed jobs per second is an upper bound from that provider. Adding workers beyond that bottleneck can increase queuing inside the dependency. Separate the desired rate from the physically achievable rate and report when the drain objective is infeasible.

```dot
"arrivals plus backlog drain" -> "desired job rate"
"desired job rate" -> "worker estimate"
"dependency quota" -> "feasible rate"
"worker estimate" -> "feasible rate"
"feasible rate" -> "scale or defer demand"
```

## Worked example

A replica handles four simultaneous jobs with average service time two seconds. We plan at 75 percent utilization. Six new jobs arrive per second and 120 jobs wait in the queue. Compare a one-minute drain window under two provider quotas and an overloaded scenario.

## Implementation

Save as `agentprod-scaling.py` and run `python agentprod-scaling.py` with Python 3.11 or newer.

```python
from math import ceil

def plan(arrivals, waiting, window, quota, max_replicas):
    if min(arrivals, waiting, quota, max_replicas) < 0 or window <= 0:
        raise ValueError("invalid input")
    per_replica = 4 * 0.75 / 2
    target = arrivals + waiting / window
    provider = quota / 2
    desired = ceil(target / per_replica)
    replicas = min(desired, max_replicas, ceil(provider / per_replica))
    capacity = min(replicas * per_replica, provider)
    spare = capacity - arrivals
    drain = 0 if waiting == 0 else (waiting / spare if spare > 0 else None)
    return replicas, capacity, drain, capacity >= target

normal = plan(6, 120, 60, 20, 20)
limited = plan(6, 120, 60, 14, 20)
growing = plan(8, 120, 60, 14, 20)
assert normal == (6, 9, 40, True)
assert limited == (5, 7, 120, False)
assert growing[2] is None and not growing[3]
assert plan(0, 0, 60, 20, 20)[0] == 0
for result in (normal, limited, growing):
    print(result)
```

```text
(6, 9.0, 40.0, True)
(5, 7.0, 120.0, False)
(5, 7.0, None, False)
```

## Reading the result

Normal demand needs eight jobs per second. Six replicas provide nine at the planned utilization, leaving three to clear the backlog in forty seconds. A lower quota limits throughput to seven, leaving only one job per second for the queue. With eight arrivals and capacity seven, the backlog cannot drain.

Use measured queue age, completion rate and downstream saturation to validate estimates. Autoscalers need startup allowances and stabilization windows to avoid rapid reversals. Drain workers gracefully during deployment, stop claiming new tasks and preserve unfinished jobs through leases or checkpoints. The example models capacity offline without deploying a cluster.

## Interview questions

### Why track oldest job age as well as depth?

A small queue can contain a single starving job. Age exposes delay that aggregate depth hides.

### Can you always scale to zero?

Only if a separate signal can start the workers again and cold-start latency is acceptable. Some workloads require a warm minimum.

### What happens during a rollout with two workflow versions?

Route resumptions to compatible workers or migrate state explicitly. Verify old and new histories before draining the previous version.

## Revision

Estimate demand including backlog, cap capacity by dependency limits and verify the drain target against observed latency.
