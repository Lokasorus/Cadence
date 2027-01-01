{"id": "devops-slo", "p": "devops", "g": "DevOps and testing", "module": "Operations and reliability", "title": "Service indicators and objectives", "level": "Beginner", "tags": ["Measure whether a learner can actually save work", "Operations and reliability"], "prerequisites": "HTTP outcomes and latency measurements", "related": ["devops-percentiles", "devops-logs"], "sources": {"Google SRE - Continuous Improvement To Get Reliability": "https://sre.google/workbook/implementing-slos/", "Google SRE - Error Budget Policy for Service Reliability": "https://sre.google/workbook/error-budget-policy/", "Metrics | OpenTelemetry": "https://opentelemetry.io/docs/concepts/signals/metrics/"}, "date": "2027-01-01"}

## Measure whether a learner can actually save work

A planner API returns 200 quickly for nearly every request. Some learners still lose edits because the service acknowledges a write before persistence. A dashboard of successful HTTP codes alone treats those events as good. Define the user outcome before selecting the measurement.

A service level indicator, or SLI, is a quantitative observation of service behavior. A service level objective, or SLO, specifies the target over a defined window. This example asks for at least 99 percent of eligible task saves to finish durably within 500 milliseconds over a rolling 28-day window. A separate agreement with customers would need its own terms. The exercise uses a hypothetical internal objective.

## Define one eligible event

Count distinct logical saves, measured from initial submission through durable confirmation, including internal retries. Assume the input has one terminal observation per operation. Include timeouts and service failures. Exclude clearly invalid user inputs under a documented rule. Track excluded events separately to catch changes in validation behavior. A missing confirmation on an eligible save fails the durability criterion.

```math
SLI=\frac{\text{eligible saves confirmed within 500 ms}}{\text{all eligible saves}}
```

The diagram checks eligibility before success. A fast response missing persistence evidence is still bad. A slow successful write is bad for this combined objective even though it may count as good in a separate durability measure.

```dot
"Save attempt" -> "Eligible?"
"Eligible?" -> "Separate count" [label="invalid input"]
"Eligible?" -> "Confirmed?" [label="valid"]
"Confirmed?" -> "Bad" [label="no"]
"Confirmed?" -> "Check elapsed" [label="yes"]
"Check elapsed" -> "Good" [label="at most 500 ms"]
"Check elapsed" -> "Bad" [label="slow"]
```

## Worked example

In one synthetic window 98 saves finish within 120 milliseconds, one finishes at exactly 500 and one finishes at 501. Two invalid forms are excluded. The numerator is 99 and the denominator 100. The first window meets the boundary exactly. Add a 100 millisecond acknowledgement without a durable record. The numerator remains 99 and the denominator becomes 101. The ratio falls to about 98.02 percent.

Each tuple below groups distinct operations sharing the same recorded attributes. Counts are event frequencies. A no-traffic window has no measurable ratio. It should trigger a coverage check before anyone interprets it as healthy.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
from fractions import Fraction

def assess(groups):
    good = eligible = excluded = 0
    for n,valid,persisted,elapsed in groups:
        if type(n) is not int or n < 0 or (elapsed is not None and elapsed < 0):
            raise ValueError("bad measurement")
        if not valid:
            excluded += n
            continue
        eligible += n
        if persisted and elapsed is not None and elapsed <= 500:
            good += n
    ratio = Fraction(good,eligible) if eligible else None
    return good,eligible,excluded,ratio

sample = [(98,True,True,120),(1,True,True,500),
          (1,True,True,501),(2,False,False,10)]
target = Fraction(99,100)
for rows,met in [(sample,True),(sample+[(1,True,False,100)],False)]:
    good,total,excluded,ratio = assess(rows)
    assert (ratio >= target) == met
    print(good,total,excluded,f"{float(ratio):.2%}",met)
assert assess([(1,True,False,None)])[-1] == 0
assert assess([(2,False,False,1)])[-1] is None
print("no eligible events gives no ratio")
```

```text
99 100 2 99.00% True
99 101 2 98.02% False
no eligible events gives no ratio
```

## Reading the result

The exact fraction is compared before display rounding. Adding rates computed independently for small intervals would give quiet and busy periods misleading influence. Add good and eligible counts over the full window, then divide. Check for gaps in instrumentation. A failure before the server receives a request may require client-side evidence.

Durability evidence can be expensive to collect for every write. Define what confirmation means for the storage system and validate it with recovery sampling. Monitor latency and durability separately alongside this combined indicator so an incident can be classified.

## Interview questions

### Why exclude invalid form submissions?

They do not represent valid requested writes under this contract. A validation regression can inflate exclusions, so monitor their share and investigate changes.

### Why measure retries as one operation?

Learners care about the final experience and total wait. Attempt-level counters remain useful for diagnosing amplification. Group attempts by a stable operation key.

### What if the objective is met globally but one region regularly fails?

Segment counts by critical user population and establish additional objectives where warranted. A high-volume healthy region can dominate a global ratio.

## Revision

Define the user action, eligibility, confirmation and time boundary. Compare raw ratios to the objective. Audit exclusions and measurement coverage.
