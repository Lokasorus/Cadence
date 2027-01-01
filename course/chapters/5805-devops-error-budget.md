{"id": "devops-error-budget", "p": "devops", "g": "DevOps and testing", "module": "Operations and reliability", "title": "Error budgets and actionable alerts", "level": "Intermediate", "tags": ["Page on rapid budget consumption while there is time to act", "Operations and reliability"], "prerequisites": "Request-based service objectives", "related": ["devops-slo", "devops-canary"], "sources": {"Google SRE - Prometheus Alerting: Turn SLOs into Alerts": "https://sre.google/workbook/alerting-on-slos/", "Google SRE - Error Budget Policy for Service Reliability": "https://sre.google/workbook/error-budget-policy/", "Google SRE - Continuous Improvement To Get Reliability": "https://sre.google/workbook/implementing-slos/"}, "date": "2027-01-01"}

## Page on rapid budget consumption while there is time to act

The planner team allows one percent of eligible saves to miss its objective over 28 days. Yesterday the rolling indicator was green. A release now causes ten percent of saves to fail. Waiting for the full 28-day figure to cross the threshold can allow substantial damage. Alert on the rate of consumption as well as the cumulative amount used.

The error budget is the tolerated number or fraction of bad events. With an objective of 99 percent the allowed bad fraction is 0.01. A burn rate compares the observed bad fraction over a shorter window with that allowance. A burn of one means the recent error fraction equals the budgeted fraction. A burn of ten means it is ten times higher.

```math
B=\frac{\text{bad events}/\text{eligible events}}{1-\text{objective}}
```

If traffic and errors stayed proportionally steady, a fresh 28-day budget would be consumed in about 2.8 days at ten times the allowance. This estimate changes with traffic variation and the actual remaining budget. A request-based budget is spent by events, so time alone is insufficient.

## Combine two observations

Use a one-hour window for sustained impact and a recent five-minute window to confirm the problem is active. Both must reach the example threshold of ten. Include a minimum event count. The short window sits inside the long one. Never add their counts. A separate slow-burn policy would catch lower-rate persistent issues.

The diagram starts with telemetry coverage. A missing or undersized sample routes to investigation. A recovered short window suppresses the urgent page, but the earlier incident still belongs in the budget record.

```dot
"Save outcomes" -> "Coverage check"
"Coverage check" -> "Long window"
"Coverage check" -> "Recent window"
"Long window" -> "Both at least 10"
"Recent window" -> "Both at least 10"
"Both at least 10" -> "Page with runbook"
```

## Worked example

A 28-day window has 200,000 eligible operations. A one-percent allowance permits 2,000 misses. If 1,400 are already bad, 600 remain at this denominator. The last hour has 1,200 bad events among 12,000 and the latest five minutes have 120 among 1,000. The rates are ten and twelve. Both justify a page under the practice policy.

After mitigation the short sample falls to two failures per thousand. The hour remains elevated. The recent burn is now 0.2 and the joint page condition clears. A missing short window must give unknown instead of recovered.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
from fractions import Fraction
allowance = Fraction(1,100)
def burn(bad,total,minimum):
    if not 0 <= bad <= total:
        raise ValueError("invalid observations")
    if total < minimum:
        return None
    return Fraction(bad,total)/allowance
def decision(hour,recent):
    long = burn(*hour,1000)
    short = burn(*recent,100)
    if long is None or short is None:
        return "check coverage"
    return "page" if min(long,short) >= 10 else "no fast page"

total, used = 200000,1400
remaining = int(total*allowance)-used
assert remaining == 600
print("remaining",remaining)
hour = (1200,12000)
for recent,want in [((120,1000),"page"),((100,1000),"page"),
                    ((2,1000),"no fast page"),((0,0),"check coverage")]:
    result = decision(hour,recent)
    assert result == want
    print(recent,result)
assert decision((120,12000),(120,1000)) == "no fast page"
```

```text
remaining 600
(120, 1000) page
(100, 1000) page
(2, 1000) no fast page
(0, 0) check coverage
```

## Reading the result

The fixture treats each pair as an independent scenario. The count check limits sensitivity to tiny samples. Low-volume services may need additional synthetic availability probes or longer windows. A single severe privacy incident requires escalation even if the error budget looks healthy.

A useful page should identify the service and window, show baseline and current rates, link recent changes and describe a safe first action. Here the responder checks recent planner releases, tests a representative save and pauses promotion while investigating. Verify recovery with fresh traffic and document the consumed budget.

## Interview questions

### Why use burn rate instead of a fixed error percentage everywhere?

A fixed error fraction has different significance under different objectives. Normalizing by each allowed fraction makes urgency comparable when the objectives are meaningful.

### Why require both windows?

A long window filters brief noise. A short window helps avoid paging on a resolved spike. The combination may delay sudden detection, so evaluate alert latency using past incidents.

### What if the budget is exhausted but current burn is low?

The immediate incident may be over. Apply the team's release policy and focus on reliability recovery. Keep operational paging tied to current actionable harm.

## Revision

Compute allowance from the objective. Compare recent and sustained burn. Preserve missing data as unknown. Separate incident response from longer-term release decisions.
