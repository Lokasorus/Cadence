{"id": "product-rice", "p": "product", "g": "Product management", "module": "Product discovery and prioritization", "title": "Prioritization with RICE and impact versus effort", "level": "Intermediate", "tags": ["Rank three options and identify when the order reverses", "Product discovery and prioritization"], "prerequisites": "Opportunity sizing and engineering effort estimates", "related": ["product-sizing", "product-alternatives"], "sources": {"RICE Prioritization Framework for Product Managers [+Examples]": "https://www.intercom.com/blog/rice-simple-prioritization-for-product-managers/", "Product Handbook | The GitLab Handbook": "https://handbook.gitlab.com/handbook/product/", "How the alpha phase works - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/agile-delivery/how-the-alpha-phase-works"}, "date": "2027-01-01"}

## Rank three options and identify when the order reverses

The team can prototype an optional section cue, improve the outline or explore automatic restoration. Each proposal has a persuasive advocate. A comparison is useful only when the options use the same time horizon, the same reach unit and a comparable definition of effort. Start by ruling out choices that violate nonnegotiable constraints.

RICE is a prioritization framework from Intercom. Reach estimates how many people encounter a change in a defined period. Impact is an agreed score for the expected benefit per affected user. Confidence discounts weak evidence. Effort estimates the total person-months required across participating disciplines. The result is a relative planning score. It has no currency value and cannot establish that a proposal is safe.

```math
RICE=\frac{\mathrm{reach}\times\mathrm{impact}\times\mathrm{confidence}}{\mathrm{effort}}
```

## Build the comparison table

Use hypothetical four-week reach, an impact scale where one means medium and two means high, and confidence as a fraction. Include accessibility testing, revision handling and rollback in the effort estimate. The optional cue and the outline can both preserve user choice. An unconditional jump fails that constraint even if its score looks attractive.

|Option|Reach|Impact|Confidence|Months|Score|
|---|---:|---:|---:|---:|---:|
|Section cue|3000|2|0.5|2|1500|
|Outline|4000|1|0.8|2.5|1280|
|Forced jump|3000|2|0.5|1|3000|

The impact versus effort view puts the cue in the higher-impact, lower-effort position relative to the outline. The outline has broader reach and stronger confidence. The diagram applies the choice constraint before ranking so a high-scoring but unacceptable option cannot win.

```dot
"Three options" -> "Exclude forced jump" [label="no choice"]
"Three options" -> "Cue and outline" [label="eligible"]
"Cue and outline" -> "Cue first" [label="reach 3000"]
"Cue and outline" -> "Outline first" [label="reach 2200"]
```

## Worked example

For the cue multiply 3,000 by two and then by 0.5. Divide by two person-months to obtain 1,500. For the outline multiply 4,000 by one and by 0.8, then divide by 2.5 to obtain 1,280.

With every other assumption fixed, each additional reachable continuer adds half a point to the cue score. Matching 1,280 therefore requires 2,560 reachable continuers. If the estimate falls to 2,200, the cue scores 1,100 and the outline becomes the preferred candidate. This is a precise question for discovery.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
from dataclasses import dataclass,replace
@dataclass(frozen=True)
class Option:
    name: str
    reach: int
    impact: float
    confidence: float
    months: float
    choice: bool = True

def score(o):
    if min(o.reach,o.impact)<0 or o.months<=0 or not 0<=o.confidence<=1:
        raise ValueError("invalid estimate")
    return o.reach*o.impact*o.confidence/o.months

cue = Option("cue",3000,2,.5,2)
outline = Option("outline",4000,1,.8,2.5)
forced = Option("forced jump",3000,2,.5,1,False)
def rank(reach):
    options = [replace(cue,reach=reach),outline,forced]
    return sorted([(score(o),o.name) for o in options if o.choice],reverse=True)
for n in [3000,2560,2200]:
    print(n,rank(n))
assert rank(3000)[0][1]=="cue" and rank(2200)[0][1]=="outline"
assert score(forced)>score(cue)
try:
    score(replace(cue,months=0))
except ValueError as e:
    print(e)
else:
    raise AssertionError("zero effort")
```

```text
3000 [(1500.0, 'cue'), (1280.0, 'outline')]
2560 [(1280.0, 'outline'), (1280.0, 'cue')]
2200 [(1280.0, 'outline'), (1100.0, 'cue')]
invalid estimate
```

## Reading the result

The script's alphabetical tie order has no decision significance. At equal scores investigate uncertainty, delivery dependencies and reversibility. Try changing the cue's effort to three months. Its score falls to 1,000, another reason to test the cost of stable section identifiers early. Delete the script after the comparison.

## Recommendation

Test a reversible cue first under central assumptions. Keep the outline alternative ready if reachable continuers fall below 2,560 or the engineering estimate rises enough to reverse the comparison. Reassess the inputs after discovery.

## Interview questions

### Why use person-months instead of elapsed months?

Parallel work can finish quickly while consuming substantial team capacity. Count design, implementation, measurement and testing consistently across alternatives.

### Should a high score override a privacy requirement?

No. Apply hard constraints first. If a redesign satisfies the constraint, recompute its effort and evidence before comparing it.

### How can confidence distort a ranking?

Arbitrary precision can make subjective judgments look measured. Record the evidence for each band and show the break-even assumption that would change the winner.

## Revision

Compare the same horizon and unit. Screen constraints before scoring. Calculate a break-even point and pursue the evidence most likely to change priority.
