{"id": "product-sizing", "p": "product", "g": "Product management", "module": "Product discovery and prioritization", "title": "Opportunity sizing with assumptions", "level": "Intermediate", "tags": ["Estimate how many interrupted learners could benefit", "Product discovery and prioritization"], "prerequisites": "Conditional proportions and scenario analysis", "related": ["product-hypothesis", "analysis-impact"], "sources": {"How to set performance metrics for your service - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/measuring-success/how-to-set-performance-metrics-for-your-service", "Plan user research for your service - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/user-research/plan-user-research-for-your-service", "RICE Prioritization Framework for Product Managers [+Examples]": "https://www.intercom.com/blog/rice-simple-prioritization-for-product-managers/"}, "date": "2027-01-01"}

## Estimate how many interrupted learners could benefit

A proposal says that every monthly learner will benefit from a new resume suggestion. The estimate counts people who never reopen a chapter, people reviewing a definition and people already finding their place quickly. Opportunity sizing starts with a relevant population and narrows it using a chain of conditional assumptions. The final number should describe the change the feature might actually produce.

Use a hypothetical four-week planning period with 10,000 distinct enrolled learners. Count at most one qualifying return per person to a partially read chapter with at least eight sections after a break of 24 hours to 30 days. This is a planning scenario. The eight fictional discovery observations are too small and deliberately constructed to determine these population rates.

## Separate eligibility, friction and recovery

Assume 40 percent make an eligible return. Of those, 75 percent intend to continue. Of the continuers, 40 percent would miss the target of 60 focused seconds at the intended section within 120 seconds of reopening. Of those misses, suppose half can be addressed by better location cues. Finally assume the proposed cue rescues half of those addressable cases.

```math
\text{recoveries}=N\,p_E\,p_{C|E}\,p_{F|C}\,p_{A|F}\,p_{R|A}
```

Each fraction is conditional on reaching the previous stage. Multiplication does not assume independent stages. Substituting an unrelated percentage of all learners for a conditional rate can drastically change the estimate. The diagram tracks distinct people through the central assumptions.

```dot
"10000 enrolled" -> "4000 eligible" [label="40 percent"]
"4000 eligible" -> "3000 continuing" [label="75 percent"]
"3000 continuing" -> "1200 misses" [label="40 percent"]
"1200 misses" -> "600 addressable" [label="half"]
"600 addressable" -> "300 recovered" [label="half"]
```

## Worked example

Start with 4,000 eligible learners. Among 3,000 continuers, 1,200 would miss the target. Six hundred might be helped by navigation. A 50 percent recovery assumption gives 300 extra successful returns. Across every eligible person this implies a gross 7.5 percentage point gain. Among continuers alone it is ten points.

Now suppose only 20 percent of addressable cases benefit. The estimate falls to 120 recoveries, or three points across eligible learners. If misleading suggestions also displace forty successes, net gain falls to eighty people. A forecast of gross benefit should never conceal possible harm.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
from math import isclose
def model(total,eligible,continuing,miss,addressable,rescue,displaced=0):
    rates = [eligible,continuing,miss,addressable,rescue]
    if total<0 or any(not 0<=p<=1 for p in rates) or displaced<0:
        raise ValueError("invalid assumptions")
    base = total*eligible
    failures = base*continuing*miss
    if displaced>base-failures:
        raise ValueError("too many displaced")
    net = failures*addressable*rescue-displaced
    return net,net/base if base else None
for r in [.2,.5,.8]:
    net,rate = model(10000,.4,.75,.4,.5,r)
    print(f"recovery {r:.0%} people {net:.0f} gain {rate:.1%}")
assert isclose(model(10000,.4,.75,.4,.5,.2,40)[0],80)
assert model(10000,0,.75,.4,.5,.5)==(0,None)
try:
    model(50,1,1,.9,.5,.5,10)
except ValueError as e:
    print(e)
else:
    raise AssertionError("invalid displacement")
```

```text
recovery 20% people 120 gain 3.0%
recovery 50% people 300 gain 7.5%
recovery 80% people 480 gain 12.0%
too many displaced
```

## Reading the result

The script treats baseline misses outside the continuation group as zero when bounding displacement. This optimistic simplification is another assumption to review. An estimate below zero means the proposed change could harm more learners than it helps. Remove the script after exploring the scenarios.

For a real review, obtain consented aggregate eligibility counts, validate intended jobs through research and test the recovery assumption with a study. Compare the value of reducing uncertainty with the engineering cost of committing immediately.

## Interview questions

### Why count distinct learners instead of reopen events?

Frequent returners would otherwise dominate the opportunity estimate. If the decision concerns minutes saved per visit, calculate that separately with an event denominator.

### What assumption should the team validate first?

Prefer a highly uncertain input that can change the decision. Here recovery from navigation friction can move the estimated gain across a proposed minimum.

### How would you report a negative scenario?

Show both recovered and displaced outcomes, then calculate the net change. Investigate which group was harmed and whether an optional alternative reduces that risk before proceeding.

## Revision

Narrow the population with conditional rates. Keep planning numbers separate from observations. Show gross benefit, possible displacement and a decision-changing sensitivity case.
