{"id": "analysis-mix", "p": "analysis", "g": "Data analysis", "module": "Product and business metrics", "title": "Segmentation and mix shifts", "level": "Intermediate", "tags": ["Separate a change in audience mix from a change in behavior", "Product and business metrics"], "prerequisites": "Weighted averages and device segments", "related": ["analysis-regression", "analysis-reshape"], "sources": {"3.2.2 Probability sampling": "https://www150.statcan.gc.ca/n1/edu/power-pouvoir/ch13/prob/5214899-eng.htm", "1.3.3.26. Scatter Plot": "https://www.itl.nist.gov/div898/handbook/eda/section3/eda33q.htm", "How to set performance metrics for your service - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/measuring-success/how-to-set-performance-metrics-for-your-service"}, "date": "2027-01-01", "project": true}

## Separate a change in audience mix from a change in behavior

A weekly dashboard shows activation falling from 74 to 48 percent. Both device teams insist their rates improved. Before looking for a defect in the code, inspect how the relative sizes of the segments changed. A combined rate weights each segment by its share of the eligible population.

A segment is a defined subset of observations. For an additive decomposition each person needs exactly one segment, with all eligible people represented. Use signup device measured before the outcome. Device used during successful study would exclude people who never studied and could itself respond to a product change.

## Hold the composition fixed

The lab uses a separate constructed example with one hundred eligible people in each period. Let the segment weight be its eligible count divided by total eligible people. The pooled rate is the sum of each weight multiplied by its segment rate. Calculate a second rate using the new segment outcomes and the previous period's weights. That standardized rate answers a descriptive question about a fixed population mix.

```math
R_t=\sum_s w_{s,t}p_{s,t},\qquad
R_{1|0}=\sum_s w_{s,0}p_{s,1}
```

The diagram moves from the old rate to the standardized rate and then to the observed new rate. This order assigns the interaction between changing weights and changing rates to the second step. Reversing the order can change the decomposition.

```dot
"Old mix and rates" -> "74 percent" [label="baseline"]
"74 percent" -> "83.25 percent" [label="new rates only"]
"83.25 percent" -> "48 percent" [label="new mix"]
```

## Worked example

In the first period mobile has 72 successes among 80 people, or 90 percent. Desktop has 2 among 20, or 10 percent. In the second period mobile has 19 among 20, or 95 percent. Desktop has 29 among 80, or 36.25 percent. Both rates increased, while desktop became a much larger share of the audience.

Using the old weights gives 0.8 times 0.95 plus 0.2 times 0.3625, or 83.25 percent. The within-segment component is positive 9.25 points. Changing the composition then reduces the result by 35.25 points. Together these movements produce the observed decline of 26 percentage points.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-mix` and add `study.py` from `course/examples/_shared`. No third-party packages are needed. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
['74.00%', '83.25%', '48.00%']
points 9.25 -35.25
check strata
```

## Reading the result

The script uses exact fractions so the decomposition reconciles before percentage rounding. A new period with no desktop observations cannot provide a desktop rate for the old mix. Preserve the unsupported comparison or choose a defensible common population. Substituting zero would manufacture poor performance.

Report the actual rate for operational planning and the standardized comparison for diagnosis. A composition change might itself be a consequence of marketing or product policy. Standardization describes how the arithmetic changes. It cannot isolate a causal effect without additional assumptions.

## Interview questions

### Why is averaging the two device percentages misleading?

It weights both devices equally even when one has four times as many people. Use observed weights for the actual population and label any standardized choice.

### Can this reversal happen with fixed segment weights?

If all segment rates improve and the same positive weights are used, the weighted sum must increase. Check missing categories or inconsistent eligibility when that invariant fails.

### Which baseline should be used for a multi-quarter review?

Choose a documented reference mix that has support across all periods. Show sensitivity to another reasonable mix and provide the observed rates as well.

## Revision

Verify exhaustive segments. Show the denominators. Compare actual and fixed-weight rates. Explain unsupported cells and avoid causal overstatement.
