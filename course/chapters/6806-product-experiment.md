{"id": "product-experiment", "p": "product", "g": "Product management", "module": "Delivery and product decisions", "title": "Experiment design and decision thresholds", "level": "Advanced", "tags": ["Make the launch rule explicit before looking at lift", "Delivery and product decisions"], "prerequisites": "Independent proportions, confidence intervals and a measurement plan", "related": ["product-measurement", "product-north-star"], "sources": {"Patterns of Trustworthy Experimentation: Pre-Experiment Stage - Microsoft Rese": "https://www.microsoft.com/en-us/research/group/experimentation-platform-exp/articles/patterns-of-trustworthy-experimentation-pre-experiment-stage/", "Patterns of Trustworthy Experimentation: During-Experiment Stage - Microsoft R": "https://www.microsoft.com/en-us/research/group/experimentation-platform-exp/articles/patterns-of-trustworthy-experimentation-during-experiment-stage/", "Diagnosing Sample Ratio Mismatch in A/B Testing - Microsoft Research": "https://www.microsoft.com/en-us/research/group/experimentation-platform-exp/articles/diagnosing-sample-ratio-mismatch-in-a-b-testing/", "statsmodels.stats.proportion.confint_proportions_2indep — statsmodels 0.15.0": "https://www.statsmodels.org/stable/generated/statsmodels.stats.proportion.confint_proportions_2indep.html", "statsmodels.stats.proportion.samplesize_proportions_2indep_onetail — statsmode": "https://www.statsmodels.org/stable/generated/statsmodels.stats.proportion.samplesize_proportions_2indep_onetail.html"}, "date": "2027-01-01", "project": true}

## Make the launch rule explicit before looking at lift

An engineer proposes comparing learners who chose Continue with those who ignored it. People who already know their next step might prefer the shortcut. That self-selection could explain a higher success rate even if the shortcut changes nothing. Random assignment makes the offer independent of preexisting intent in expectation.

## Experiment protocol for the fictional reader

**Population and unit.** Enroll consenting learners at their first eligible same-device return to a partially read chapter of eight or more sections after 24 through 720 hours. Fix the destination task before assignment. Randomly shuffle a concealed schedule with 2,000 ordinary reader slots and 2,000 optional cue slots. Take at most 4,000 learners over four weeks, one slot each. Freeze enrollment at capacity. If enrollment falls short at close, report an incomplete study.

**Outcomes.** Compare everyone by original allocation, including invalid saved locations. Count at least 60 focused seconds at the intended section within 120 seconds. Separately count a first deliberate navigation landing elsewhere, once per learner. An early observed exit remains in the denominator. Audit missing outcomes, duplicate assignments and imbalances before interpreting lift.

**Decision.** Read efficacy once after the fixed window. Require the lower endpoint of the two-sided 95 percent improvement interval to exceed three percentage points and the upper endpoint of the added wrong-destination interval to be below half a point. Equality fails. These are business thresholds for this exercise. Either failed condition blocks expansion. Stop immediately on journal damage or disclosure. Safety monitoring continues throughout.

The diagram treats the checks as a conjunction. A large gain in focused time cannot compensate for an unsafe destination.

```dot
"First return" -> "A or B" [label="allocate once"]
"A or B" -> "Integrity" [label="all assignments"]
"Integrity" -> "Hold" [label="gaps"]
"Integrity" -> "Two bounds" [label="complete"]
"Two bounds" -> "Review" [label="both clear"]
"Two bounds" -> "Revise" [label="either misses"]
```

## Worked example

In the synthetic result A has 1,200 successes and B has 1,360. Subtract 60 percent from 68 percent to obtain eight percentage points of absolute lift. For independent arms use a large-sample unpooled interval. Each arm contributes its own estimated variance.

```math
d=\hat p_B-\hat p_A
```

```math
SE=\sqrt{\frac{\hat p_A(1-\hat p_A)}{n_A}+\frac{\hat p_B(1-\hat p_B)}{n_B}}
```

The success standard error is about 0.0151. Subtracting 1.96 standard errors leaves roughly 5.04 points, above the three-point floor. For wrong destinations, 12 and 24 learners yield rates of 0.6 and 1.2 percent. Even the point difference exceeds the allowed increase. Compare full precision and round only for display.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/product-experiment` and add `release.py` from `course/examples/_shared`. Use only the supplied synthetic case. No external packages or accounts are required. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
success points 5.035 8.0 10.965
wrong points 0.015 0.6 1.185
revise destination safety
0.006 planning estimate per arm 3745
0.012 planning estimate per arm 7445
```

## Reading the result

Why plan a larger study even if the team fixes the defect? Assuming equal true error rates, the approximate sample per arm for an 80 percent chance of clearing the upper bound is twice the baseline Bernoulli variance times the squared sum of the 97.5th and 80th normal percentiles divided by the squared tolerance. Doubling the assumed error rate nearly doubles the budget. Four thousand slots are a capacity limit, with little assurance for rare harm.

The normal approximation can be unreliable near zero. The count check only screens obvious failures. Before a real study preselect a suitable score interval and simulate power for both criteria, attrition and any clustering. The two displayed intervals have individual coverage. They do not form a simultaneous 95 percent region.

## Interview questions

### Why use percentage points?

The floor specifies absolute additional successes per hundred assigned learners. Relative lift would change meaning with the baseline.

### What if the daily chart clears both thresholds on day three?

Follow the fixed evaluation plan. Repeated early decisions change error rates unless a sequential method was specified in advance.

### What if two classmates share one device?

Their exposures may interfere. Isolate profiles or randomize clusters and adjust the analysis and sample size for dependence.

## Revision

Randomize before display. Preserve allocation, check measurement and report both bounds. Size for the stringent guardrail and distinguish capacity from power.
