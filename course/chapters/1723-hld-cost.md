{"id": "hld-cost", "p": "system", "g": "Production", "title": "Cost", "level": "Intermediate", "tags": ["Compare two architectures per successful operation", "Production"], "prerequisites": "Traffic estimates, storage units and capacity headroom", "related": ["hld-cloud", "hld-serverless", "hld-capacity"], "sources": {"AWS Well-Architected · Cost optimization": "https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/welcome.html", "NIST · The Definition of Cloud Computing": "https://csrc.nist.gov/pubs/sp/800/145/final"}, "date": "2027-01-01"}

## Compare two architectures per successful operation

A note export team sees that a function costs a fraction of a cent per run. A permanent worker costs more each hour even while idle. Which choice is cheaper when a burst arrives at midnight, ten percent of jobs require another attempt and users download large files? Pricing one component cannot answer that question. Define the business outcome and the resource usage needed to achieve it.

Use cost per successful export as the primary unit. Costs include fixed capacity, per-attempt compute, storage over time, requests, retrieval and network transfer. Failed attempts consume resources without increasing the successful count. Distinguish decimal GB from binary GiB and monthly storage charges from one-time transfer. Choose one time window and an explicit accounting boundary for shared resources.

```dot
"Low function price" -> "Choose by invocation"
"Retries" -> "Ignored cost"
"Downloads" -> "Ignored cost"
"Storage" -> "Ignored cost"
```

## Build a usage ledger with units

When `POST /exports` accepts a job, assign a stable operation ID. Record `usage(operation,attempt,computeSeconds,bytesStored,bytesSent,outcome)` without copying document contents. Meter each attempt separately. `GET /reports/unit-cost` aggregates by service and month, divides spend by distinct completed operations and reports incomplete jobs separately. Reconcile estimated rates with an authorized billing export and assign shared infrastructure consistently.

Compare alternatives at the same reliability, security, retention and latency targets. A cheaper single worker is not a substitute for a redundant fleet when failover is required. Check peak throughput independently of monthly totals. A fleet saving money at average load may fail a deadline unless it can scale or drain a bounded backlog.

```dot
"Attempts" -> "Compute charge"
"Retention" -> "Storage charge"
"Downloads" -> "Transfer charge"
"Compute charge" -> "Monthly spend"
"Storage charge" -> "Monthly spend"
"Transfer charge" -> "Monthly spend"
"Monthly spend" -> "Divide by completed jobs"
```

## Worked example

Use fictional accounting units for a 30-day month. Each success averages 1.1 attempts, generates a 2 MB file retained for five days and has one complete download. At one million successful exports per month, steady-state average storage is about 333.33 GB. Outbound transfer totals 2,000 GB. At peak 50 downloads/s, bandwidth reaches 100 MB/s. Storage costs 0.03 units per GB-month and transfer costs 0.04 per GB.

Assume a managed function costs 0.00012 per attempt. A reserved worker fleet costs 90 per month plus 0.00002 per attempt within its tested capacity. The variable cost difference is 0.00010 per attempt. Dividing 90 by that difference gives a crossover at 900,000 attempts, or about 818,182 successes at this retry rate. Common storage and transfer charges cancel in that comparison.

## Implementation

Save as `hld-cost.py` and run `python hld-cost.py` with Python 3.11 or newer.

```python
from decimal import Decimal as D

def estimate(completed, attempt_factor):
    if completed <= 0 or attempt_factor < 1:
        raise ValueError("invalid volume")
    attempts = D(completed) * attempt_factor
    transfer_gb = D(completed) * D("0.002")
    storage_gb = transfer_gb * 5 / 30
    common = storage_gb * D("0.03") + transfer_gb * D("0.04")
    functions = attempts * D("0.00012") + common
    workers = D("90") + attempts * D("0.00002") + common
    return functions, workers

for count in (100_000, 1_000_000):
    f, w = estimate(count, D("1.1"))
    print(count, f"{f:.2f}", f"{w:.2f}", f"best per 1000: {min(f, w)*1000/count:.3f}")
assert estimate(100_000, D("1.1"))[0] < estimate(100_000, D("1.1"))[1]
assert estimate(1_000_000, D("1.1"))[1] < estimate(1_000_000, D("1.1"))[0]
assert estimate(900_000, D("1"))[0] == estimate(900_000, D("1"))[1]
```

```text
100000 22.20 101.20 best per 1000: 0.222
1000000 222.00 202.00 best per 1000: 0.202
```

## Reading the result

At 100,000 completions the function avoids a large idle commitment. At one million, workers cost 202 versus 222 for functions. Ninety units are common storage and transfer cost in that larger case. Arithmetic is constant per scenario. Constructing the ledger scales with attempts and may require deduplicating delayed billing events. The steady-state storage assumption ignores startup and end-of-month changes.

Monitor cost per success, retries, idle capacity and unexpected regional transfer. Restrict billing access and set budget alerts with owners. Sensitivity analysis should vary retention, retry frequency, download count and the extra fleet needed for peaks. These illustrative rates exclude taxes, tiered discounts and support. A production decision needs the applicable contract and measured usage.

## Interview questions

### Why count successful jobs separately from invocations?

Retries increase the denominator of an invocation-based metric even when no additional user benefits. Cost per completion exposes that waste.

### When does the crossover calculation stop applying?

The fixed fleet may need another capacity step, serverless prices may change by tier or architectures may incur different transfer and storage costs. Recompute for each interval.

### What would you optimize before choosing a cheaper runtime?

Identify the dominant measured expense. Reducing duplicate downloads, avoidable retries or unnecessary retention may save more than a compute migration while preserving the service objective.

## Revision

Define the success unit, normalize time and size, include retries and common costs, then test the break-even estimate against peak feasibility.
