{"id": "devops-percentiles", "p": "devops", "g": "DevOps and testing", "module": "Operations and reliability", "title": "Metrics and percentiles", "level": "Beginner", "tags": ["Describe slow requests without hiding them in an average", "Operations and reliability"], "prerequisites": "Sorting and arithmetic means", "related": ["devops-logs", "devops-canary"], "sources": {"Metrics | OpenTelemetry": "https://opentelemetry.io/docs/concepts/signals/metrics/", "Histograms and summaries | Prometheus": "https://prometheus.io/docs/practices/histograms/"}, "date": "2027-01-01"}

## Describe slow requests without hiding them in an average

Most planner searches return quickly. A small group takes nearly a second. The mean looks acceptable and the team cannot explain why a learner reports repeated delays. A distribution answers a different question from an average. It describes how much of the observed traffic falls at or below a given latency.

A counter accumulates events, such as completed requests. A gauge records a current value such as in-flight requests. A histogram groups observations into buckets with boundaries such as 100, 300 and 1000 milliseconds. With consistent cumulative buckets across servers, adding bucket counts lets the team estimate the combined distribution. Averaging two servers' percentiles does not generally produce a percentile of their combined traffic.

## Name the quantile convention

This exercise uses a nearest-rank percentile. Sort the complete observations, multiply the desired fraction by the sample count and take the ceiling. Select that one-based position. Some libraries interpolate between adjacent values. Record the convention before reconciling dashboards.

```math
r=\lceil p N\rceil,\qquad Q(p)=x_{(r)}
```

The diagram splits exact sorted samples from bucketed observations. A bucket tells us a range containing an observation. Without assumptions about within-bucket values it cannot recover the exact raw number.

```dot
"20 searches" -> "Sort milliseconds"
"Sort milliseconds" -> "Rank 19" [label="p95"]
"Rank 19" -> "400 ms"
"20 searches" -> "Cumulative buckets"
"Cumulative buckets" -> "Above 300 to 500" [label="rank 19"]
```

## Worked example

Server A handles eighteen searches at 50 milliseconds each. Server B handles two searches at 400 and 900 milliseconds. Total measured time is 2,200 milliseconds across twenty observations, so the mean is 110 milliseconds. Rank ten gives a median of 50. Rank nineteen gives a p95 of 400. Rank twenty gives a p99 of 900. With only twenty samples, p99 is just the maximum under this convention.

Compute each server's p95 separately. A reports 50 and B reports 900. Their simple average is 475. Even weighting by request count gives 135, far from the combined p95. Add the cumulative counts instead. Eighteen finish within 300 and nineteen within 500.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
from math import ceil
from fractions import Fraction

def percentile(values,p):
    if not values or not 0 < p <= 1:
        raise ValueError("missing samples or bad fraction")
    if any(v < 0 for v in values):
        raise ValueError("negative latency")
    return sorted(values)[ceil(p*len(values))-1]

a, b = [50]*18, [400,900]
both = a+b
p = Fraction(95,100)
summary = [percentile(both,Fraction(k,100)) for k in (50,95,99)]
assert summary == [50,400,900]
print("mean",sum(both)//len(both),"percentiles",summary)
local = [percentile(v,p) for v in (a,b)]
assert sum(local)/2 == 475
bounds = [100,300,500,1000]
def buckets(rows):
    return [sum(x <= bound for x in rows) for bound in bounds]
combined = [x+y for x,y in zip(buckets(a),buckets(b))]
assert combined == buckets(both) == [18,18,19,20]
print("cumulative",combined)
for values in ([],[-1]):
    try:
        percentile(values,p)
    except ValueError as e:
        print(e)
    else:
        raise AssertionError("invalid sample accepted")
```

```text
mean 110 percentiles [50, 400, 900]
cumulative [18, 18, 19, 20]
missing samples or bad fraction
negative latency
```

## Reading the result

The exact version sorts a copy, taking time proportional to N log N and extra space for the ordered sample. A bounded histogram is cheaper to retain over a long window. Use consistent bucket boundaries with extra resolution around the service objective. Include a count for observations above the final finite boundary in production.

A missing interval is not a zero-latency observation. Define whether retries, timeouts and failures are included. Excluding timed-out requests can make latency appear better during an outage. Report outcome counts alongside the distribution.

## Interview questions

### What does p95 of 400 milliseconds mean here?

At least 95 percent of the measured requests completed in 400 milliseconds or less. It does not guarantee the same experience for every learner.

### Can a percentile decrease while reliability worsens?

Yes. If slow requests time out and disappear from the sample, the remaining distribution can look faster. Inspect the sampling rule and timeout counts together.

### How would you combine several regions?

Aggregate compatible histogram counts over the same interval and estimate the global quantile. Keep regional breakdowns too, because a low-volume region can have serious delays hidden by larger populations.

## Revision

State the sample unit and quantile convention. Use ranks on sorted values. Combine bucket counts before estimating quantiles. Report missing and failed observations.
