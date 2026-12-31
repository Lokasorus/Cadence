{"id": "hld-slo", "p": "system", "g": "Fundamentals", "title": "SLA SLO SLI", "level": "Intermediate", "tags": ["Turn a service promise into a measurable error budget", "Fundamentals"], "prerequisites": "Time windows, eligible requests and percentages", "related": ["hld-availability", "hld-metrics", "hld-reliability"], "sources": {"Google SRE · Service level objectives": "https://sre.google/sre-book/service-level-objectives/", "Google SRE Workbook · Implementing SLOs": "https://sre.google/workbook/implementing-slos/", "Google SRE · Embracing risk": "https://sre.google/sre-book/embracing-risk/"}, "date": "2026-12-31"}

## Turn a service promise into a measurable error budget

A team says its sync endpoint is reliable because almost every request returns HTTP 200. Students report that edits sometimes vanish after a device reconnects. A response code measures only part of the journey. Define a service-level indicator, or SLI, as a measurable fraction of events that satisfy a user-visible condition. A service-level objective, or SLO, is a target for that indicator over a window. A service-level agreement, or SLA, sets an externally agreed commitment and the consequences or remedies specified by that agreement.

For this hypothetical service the internal objective is 99.9% good sync operations over a rolling 28 days. An eligible operation is an authorized, well-formed edit within the documented limits. A good operation commits durably and becomes readable by the same user within two seconds of the first attempt. Group retries by operation ID. A separate illustrative agreement might use a different window and measure only availability. Never infer its terms from the engineering target.

## Make the observer part of the design

`PUT /changes/{operation}` records an owner-scoped change and version. `GET /changes/{operation}` reads its receipt. Store `outcome(owner,operation,first_seen,committed_at,visible_at)` and deduplicate retried observations. An edge observer records eligible starts so requests lost before reaching an application process do not disappear from the denominator. Use a consistent observation clock or account for clock error when comparing times.

```dot
"Application responses" -> "Count HTTP 200"
"Count HTTP 200" -> "Missing visibility evidence"
```

Join starts and visibility observations after the two-second deadline and a defined telemetry grace period. Separate missing telemetry from proven bad outcomes and investigate gaps. Bound access to operation identifiers and retain aggregate counts where possible. A delayed visibility event may require correcting a recent bucket. An edit that truly missed the deadline remains bad even after it eventually appears.

```dot
"Eligible starts" -> "Join by operation"
"Read visibility" -> "Join by operation"
"Join by operation" -> "Mature good and total"
"Mature good and total" -> {"28 day budget" "Recent burn rate"}
```

## Worked example

With two million eligible operations, 99.9% allows 2,000 bad operations. If 1,500 already missed the target, 500 remain at the current denominator. A recent interval with 60 bad operations in 10,000 has an error fraction of 0.006. The allowed fraction is 0.001, so the service is consuming budget at six times the target rate. The recent interval is already included in the long window.

Assume 180 peak writes/s and 2 KB per edit, giving 360 KB/s of payload. At 100 bytes per outcome, two million records occupy 200 MB before indexes. A rolling window expires old observations. An exact exhaustion forecast needs the future traffic distribution and the events about to age out.

## Implementation

Save as `hld-slo.py` and run `python hld-slo.py` with Python 3.11 or newer.

```python
from fractions import Fraction

def budget(total, bad, target):
    if total <= 0 or not 0 <= bad <= total or not 0 < target < 1:
        raise ValueError("invalid observation")
    allowed_fraction = 1 - target
    allowed = int(total * allowed_fraction)
    actual = Fraction(total - bad, total)
    burn = Fraction(bad, total) / allowed_fraction
    return allowed, allowed - bad, actual >= target, burn

goal = Fraction(999, 1000)
for total, bad in [(2_000_000, 1500), (10_000, 60), (1000, 1), (999, 1)]:
    allowed, remaining, met, rate = budget(total, bad, goal)
    print(total, allowed, remaining, met, round(float(rate), 3))

assert budget(1000, 1, goal)[2]
assert not budget(999, 1, goal)[2]
try:
    budget(0, 0, goal)
except ValueError:
    print("no traffic")
```

```text
2000000 2000 500 True 0.75
10000 10 -50 False 6.0
1000 1 0 True 1.0
999 0 -1 False 1.001
no traffic
```

## Reading the result

Exact fractions avoid rounding an almost compliant value up to the threshold. One failure in 1,000 meets the objective exactly. One in 999 fails even if a dashboard rounds both percentages to one decimal place. Negative remaining budget expresses an overrun. Zero traffic needs a separate state.

The calculation uses a fixed number of arithmetic operations per window. For continuous monitoring, maintain timestamped buckets and rolling sums. Use a short window for rapid detection and a longer one to confirm sustained damage. A small denominator can produce an extreme rate after one event, so inspect volume and synthetic probes. Agree in advance when to slow risky releases, prioritize repairs and review incidents.

## Interview questions

### Why separate an SLI from an SLO?

The indicator reports observed performance. The objective determines what level is acceptable over a specific period. Changing a target should not silently redefine the measurement.

### Can we average each day's success percentage?

Only with equal denominators or appropriate weights. Sum good operations and eligible operations over the window, then divide. A quiet day's result should not dominate a busy deadline.

### Does sixfold burn mean exactly one sixth of the month remains?

That projection assumes a full starting budget, roughly uniform traffic and a stable rate. A rolling window also loses older events. Use the rate as an urgency signal and inspect current remaining budget and expected traffic separately.

## Revision

Define eligible events, good outcomes and the measurement window. Compare the observed indicator with its objective and use budget consumption to guide action.
