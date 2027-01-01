{"id": "devops-capacity", "p": "devops", "g": "DevOps and testing", "module": "Operations and reliability", "title": "Capacity planning and cloud cost", "level": "Intermediate", "tags": ["Estimate the cost of a peak without planning from the daily average", "Operations and reliability"], "prerequisites": "Load tests and request rates", "related": ["devops-load", "devops-hpa"], "sources": {"Capability: Unit Economics": "https://www.finops.org/framework/capabilities/unit-economics/", "Google SRE: Load Balancing with Client Side Throttling": "https://sre.google/sre-book/handling-overload/"}, "date": "2027-01-01"}

## Estimate the cost of a peak without planning from the daily average

The planner handles most traffic after evening lectures. A monthly average suggests two replicas are enough. The busiest fifteen minutes require more, and one replica may be unavailable during maintenance. A useful capacity plan specifies which demand, measured throughput and failure condition it covers. A cost estimate also needs units and a statement of what is excluded.

Assume a load experiment found that one replica sustains 50 requests per second while meeting a chosen latency target. Use only 80 percent of that measured rate for planning. The remaining margin covers short bursts and uncertainty. Add one spare replica to tolerate a single loss. These are synthetic engineering assumptions. A measured limit already incorporating headroom should not have the same margin deducted twice.

## Convert demand into billed hours

```math
R=\left\lceil\frac{\lambda}{q u}\right\rceil+f
```

Here lambda is peak requests per second, q is sustainable requests per second per replica, u is the planned usable fraction and f is spare capacity in replicas. Round up before adding spares. If instances are billed by active hours, multiply each period's replica count by its duration and hourly price. Include fixed charges separately.

The diagram separates peak sizing from cost. Holding the peak count all day gives a different estimate from scheduling extra replicas only for the known peak period. A real schedule also needs startup time, scale-down delay and workload variability.

```dot
"180 requests per second" -> "40 per replica" [label="usable rate"]
"40 per replica" -> "Five active" [label="round up"]
"Five active" -> "Six provisioned" [label="one spare"]
"Six provisioned" -> "Peak hours"
"Off-peak count" -> "Other hours"
"Peak hours" -> "Monthly estimate"
"Other hours" -> "Monthly estimate"
```

## Worked example

Use a 30-day month and a hypothetical price of USD 0.08 per replica-hour. The peak is 180 requests per second for four hours a day. The rest of the day peaks at 60. The usable per-replica budget is 40. Six replicas cover peak with one spare and three cover the rest. Daily use is 24 peak replica-hours plus 60 off-peak replica-hours. Multiply 84 by 30 for 2,520 replica-hours.

Variable compute cost is USD 201.60. Add USD 40 for an illustrative fixed monthly component. The total is USD 241.60. Six replicas continuously would cost USD 385.60 including the same fixed component. At a million successful saves the scheduled estimate is about 24 cents per thousand saves.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
from decimal import Decimal as D
from math import ceil

def size(demand,rate=50,usable=D("0.8"),spares=1):
    if demand < 0 or rate <= 0 or not 0 < usable <= 1 or spares < 0:
        raise ValueError("invalid capacity input")
    return ceil(D(demand)/(D(rate)*usable))+spares

def bill(schedule):
    if sum(h for h,_ in schedule) != 24 or any(h<0 for h,_ in schedule):
        raise ValueError("expected one day")
    hours = 30*sum(h*size(demand) for h,demand in schedule)
    return hours,D("40")+hours*D("0.08")

hours,cost = bill([(4,180),(20,60)])
assert (hours,cost) == (2520,D("241.60"))
assert bill([(24,180)])[1] == D("385.60")
print("replica hours",hours,"USD",cost)
print("USD per thousand", (cost*1000/1000000).quantize(D("0.01")))
assert size(200) == 6 and size(201) == 7
print("replicas at 200 and 201",size(200),size(201))
try:
    bill([(3,180),(20,60)])
except ValueError as error:
    print(error)
else:
    raise AssertionError("missing hour")
```

```text
replica hours 2520 USD 241.60
USD per thousand 0.24
replicas at 200 and 201 6 7
expected one day
```

## Reading the result

The boundary test shows a one-request-per-second increase can require another whole replica. Decimal arithmetic keeps prices in base ten until the final display rounding. The estimate excludes network transfer, storage growth, regional differences, taxes and contractual discounts. It is an exercise in unit economics with fictional prices.

An upstream bottleneck can invalidate the linear throughput assumption. At six replicas check maximum database connections and measure the dependency under representative traffic. Validate the failure scenario by removing one disposable test worker while monitoring latency and errors. Cost per successful operation should use the same time window and cost scope as its denominator.

## Interview questions

### Why use a peak interval instead of daily volume?

A day can hide concentrated arrivals. Size for a relevant demand window and check bursts shorter than the scale-up delay.

### Does adding one spare tolerate a zone failure?

Only if the lost capacity fits that spare. Map replicas across failure domains and calculate remaining throughput after the largest planned loss.

### What could erase the apparent savings?

Slow startup, billing granularity, minimum commitments or downstream bottlenecks can change the result. Recalculate from actual billed hours and observed successful operations before deciding.

## Revision

Name the demand interval and throughput constraint. Reserve explicit margin. Round replica counts upward. Sum replica-hours and state cost exclusions.
