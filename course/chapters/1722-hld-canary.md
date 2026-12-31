{"id": "hld-canary", "p": "system", "g": "Production", "title": "Canary", "level": "Advanced", "tags": ["Decide whether the first release cohort can safely expand", "Production"], "prerequisites": "Release routing, metrics and basic sampling", "related": ["hld-bluegreen", "hld-monitoring", "hld-cicd"], "sources": {"Google SRE Workbook · Canarying releases": "https://sre.google/workbook/canarying-releases/", "Google SRE · Monitoring distributed systems": "https://sre.google/sre-book/monitoring-distributed-systems/"}, "date": "2027-01-01"}

## Decide whether the first release cohort can safely expand

A new search ranker passes integration tests but may behave differently on unusual production queries. Sending every user to it immediately gives the fastest rollout and the largest possible exposure. A canary starts with a deliberately limited cohort, compares the candidate against a concurrent baseline and expands only when the evidence satisfies a predeclared policy.

A cohort is the unit assigned to a version. Assigning by user keeps a session stable across requests. Assigning by request increases mixing but can make a user's experience inconsistent. Some changes must be assigned by tenant or document to avoid incompatible writers. A control group should experience comparable traffic and dependencies. Comparing Monday morning's candidate to Sunday night's baseline confounds the release with load and user behavior.

```dot
"All requests" -> "New ranker"
"New ranker" -> "Unexpected errors"
"Unexpected errors" -> "Entire fleet affected"
```

## Separate assignment from the release decision

`GET /search` maps an internal opaque cohort ID and experiment identifier into a stable bucket. Record `observation(release,region,route,result,duration)` with bounded dimensions. A deployment controller reads eligible counts, error fractions, latency and guardrail metrics. `POST /rollouts/{id}/advance` requires the current generation, adequate exposure and an approved decision. Restrict manual overrides and record their reasons.

Evaluate both absolute health and change relative to the baseline. If both versions are unhealthy, stop expansion and investigate a shared outage. A sharp candidate-only regression should stop new assignments and drain ongoing work. Insufficient data should lead to a hold. Even a healthy candidate needs representative traffic, enough time to encounter periodic jobs and a compatible rollback path.

```dot
"Stable assignment" -> "Control 95 percent"
"Stable assignment" -> "Canary 5 percent"
"Control 95 percent" -> "Compare aligned windows"
"Canary 5 percent" -> "Compare aligned windows"
"Compare aligned windows" -> "Hold, expand or revert"
```

## Worked example

At 2,000 requests/s peak, a 5% request share implies around 100 candidate requests/s. A five-minute window contains about 30,000 candidate requests if peak traffic persists. At 1 KB per response the candidate serves 100 KB/s. Keeping one 120-byte observation per request for the whole fleet during that window costs 72 MB. With user assignment, uneven request counts can change the observed fraction.

Assume a minimum of 1,000 observations on each version, a 1% absolute error ceiling and an allowed increase of 0.5 percentage points. The code treats these thresholds as operational rules. It does not claim statistical significance or automate real routing.

## Implementation

Save as `hld-canary.py` and run `python hld-canary.py` with Python 3.11 or newer.

```python
from hashlib import sha256

def bucket(subject):
    data = ("rank-v2/" + subject).encode()
    return int.from_bytes(sha256(data).digest()[:8], "big") % 10000

def decide(control, candidate):
    for errors, total in (control, candidate):
        if not 0 <= errors <= total:
            raise ValueError("invalid counts")
    a, n = control
    b, m = candidate
    if min(n, m) < 1000:
        return "hold"
    if a * 100 > n:
        return "investigate baseline"
    if b * 100 > m or 200 * (b * n - a * m) > n * m:
        return "revert"
    return "eligible"

people = [str(i) for i in range(10000)]
small = {p for p in people if bucket(p) < 500}
large = {p for p in people if bucket(p) < 2000}
assert small and small < large
for sample in [(1, 100), (8, 1000), (24, 2000), (3, 1000)]:
    print(sample, decide((20, 10000), sample))
assert decide((200, 10000), (10, 1000)) == "investigate baseline"
```

```text
(1, 100) hold
(8, 1000) revert
(24, 2000) revert
(3, 1000) eligible
```

## Reading the result

The first cohort is too small. Eight failures per thousand is below the absolute ceiling yet exceeds the baseline of 0.2% by 0.6 percentage points. The third result breaches the absolute ceiling. Three per thousand qualifies under these example rules. Integer cross-products avoid rounding a borderline result before comparison. Assignment takes linear time in identifier length and needs no per-user storage for a fixed configuration.

Monitor cohort balance, missing metrics, tail latency and downstream saturation. Define independent emergency stops even before the minimum sample is reached. Rare failures may require much larger samples or a longer hold. Avoid putting personal identifiers in labels. Blue-green switching is attractive when simultaneous version behavior is unsafe.

## Interview questions

### Why keep a stable hash across rollout percentages?

Raising the bucket threshold keeps earlier participants in the candidate group and adds others. A fresh random selection at every stage makes outcomes harder to interpret.

### Does zero observed failure prove low risk?

A small sample may miss an infrequent defect. Consider the plausible failure frequency, traffic diversity and observation time before expanding.

### What if a shared database slows both versions?

The baseline is no longer a healthy comparator. Halt expansion, inspect resource saturation and test whether the candidate changed shared load.

## Revision

Choose the assignment unit, observe a comparable control and define hold, rollback and expansion rules in advance. Validate evidence quality before acting.
