{"id": "devops-canary", "p": "devops", "g": "DevOps and testing", "module": "Continuous delivery and infrastructure", "title": "Canary analysis and rollback criteria", "level": "Advanced", "tags": ["Decide whether a small release should expand", "Continuous delivery and infrastructure"], "prerequisites": "Rates and staged releases", "related": ["devops-blue-green", "devops-delivery"], "sources": {"Google SRE - Canary Release: Deployment Safety and Efficiency": "https://sre.google/workbook/canarying-releases/", "Google SRE: Role of Release Engineer and Best Practices": "https://sre.google/sre-book/release-engineering/"}, "date": "2027-01-01"}

## Decide whether a small release should expand

A new planner revision receives five percent of traffic. Across the whole service the error rate rises by less than one percentage point. The candidate's users experience a much larger change. A global dashboard averages their experience with a much larger control group. Compare the two populations directly before increasing exposure.

A canary is a limited release observed against a reference population. Define the unit of assignment and the measurement unit separately. Here the example assumes stable user assignment and counts completed API attempts over a fixed ten-minute window. A failed attempt contributes once to the numerator. All eligible attempts, including failures, contribute to the denominator. A user can make many attempts, so request counts are not independent learner counts.

## Set the decision before reading results

The practice policy requires at least 1,000 requests in each group. A candidate error rate at least one percentage point above control triggers reversal. An increase of at least 0.25 percentage points pauses expansion. Smaller differences are eligible for the next stage only when both groups stay below the absolute two-percent failure ceiling. A shared incident pauses instead of attributing harm to the candidate without evidence.

```math
\Delta_{pp}=100\left(\frac{e_{candidate}}{n_{candidate}}-\frac{e_{control}}{n_{control}}\right)
```

The diagram starts with measurement quality. Missing or insufficient observations cannot justify expansion. These thresholds are illustrative operational rules. They are not a statistical proof of safety or general production defaults. A confirmed privacy or data integrity failure should halt exposure independently of sample size.

```dot
"Ten-minute window" -> "Check counts"
"Check counts" -> "Hold" [label="too little data"]
"Check counts" -> "Compare rates"
"Compare rates" -> "Reverse" [label="harm threshold"]
"Compare rates" -> "Hold" [label="uncertain or shared"]
"Compare rates" -> "Next stage" [label="within limits"]
```

## Worked example

The control records 95 failures among 19,000 requests, or 0.5 percent. The candidate records 20 failures among 1,000, or two percent. The difference is 1.5 percentage points. The relative ratio is four, but the rule uses the absolute difference. The combined rate is 115 divided by 20,000, or 0.575 percent. That small aggregate change hides a clear rollback signal in the candidate group.

At the same control rate, 15 failures in 1,000 yields exactly one percentage point of excess harm. Test equality explicitly. With only 100 candidate requests, a single failure is too little evidence for this rule to expand.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
from fractions import Fraction

def decide(control,candidate):
    for errors,total in (control,candidate):
        if not (type(total) is int and type(errors) is int and 0 <= errors <= total):
            raise ValueError("invalid counts")
    if min(control[1],candidate[1]) < 1000:
        return "hold for data"
    base = Fraction(*control)
    trial = Fraction(*candidate)
    delta = 100*(trial-base)
    if delta >= 1:
        return "reverse"
    if max(base,trial) >= Fraction(2,100):
        return "hold incident"
    if delta >= Fraction(1,4):
        return "hold difference"
    return "next stage"

base = (95,19000)
for sample,want in [((20,1000),"reverse"),((15,1000),"reverse"),
                    ((8,1000),"hold difference"),((6,1000),"next stage"),
                    ((1,100),"hold for data"),((0,0),"hold for data")]:
    outcome = decide(base,sample)
    assert outcome == want
    print(sample,outcome)
assert decide((25,1000),(26,1000)) == "hold incident"
try:
    decide(base,(1001,1000))
except ValueError:
    print("invalid counts rejected")
else:
    raise AssertionError("invalid sample accepted")
```

```text
(20, 1000) reverse
(15, 1000) reverse
(8, 1000) hold difference
(6, 1000) next stage
(1, 100) hold for data
(0, 0) hold for data
invalid counts rejected
```

## Reading the result

Exact rational arithmetic keeps comparison at a policy boundary independent of displayed rounding. The code checks validity before sample size and sample size before division. A zero-traffic candidate cannot pass. The difference rule takes precedence over the shared ceiling when the candidate is substantially worse.

Check that the groups cover similar devices, regions, operation types and times. A canary limited to slow devices can look worse for reasons unrelated to the code. Retries may inflate counts. For inference consider user-level outcomes, uncertainty and a prespecified monitoring procedure. Monitor latency and data quality too.

## Interview questions

### Why compare rates instead of failure counts?

Unequal exposure changes the number of opportunities to fail. Normalize by eligible attempts. For a learner-level claim use a learner denominator.

### What should happen if the canary receives no traffic?

Pause and inspect assignment, routing and telemetry. Zero observed failures with no observations conveys no reliability information.

### What if the candidate improves errors but doubles latency?

A release needs multiple guardrails. Define a latency limit and compare equivalent request mixes. Pause or reverse if a critical guardrail is violated despite the error improvement.

## Revision

Separate control and candidate. Define the unit, window, denominator and minimum evidence. Compare unrounded values. Test equality, missing data and shared incidents.
