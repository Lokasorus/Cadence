{"id": "product-north-star", "p": "product", "g": "Product management", "module": "Delivery and product decisions", "title": "North star metrics and guardrails", "level": "Intermediate", "tags": ["Define success without rewarding unnecessary taps", "Delivery and product decisions"], "prerequisites": "Denominators, outcome measures and guardrails", "related": ["product-requirements", "product-thinking", "analysis-denominators"], "sources": {"North Star Playbook - Amplitude | Amplitude": "https://amplitude.com/books/north-star", "Every Product Needs a North Star Metric: Here’s How to Find Yours": "https://amplitude.com/blog/product-north-star-metric", "How to set performance metrics for your service - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/measuring-success/how-to-set-performance-metrics-for-your-service", "Patterns of Trustworthy Experimentation: Pre-Experiment Stage - Microsoft Rese": "https://www.microsoft.com/en-us/research/group/experimentation-platform-exp/articles/patterns-of-trustworthy-experimentation-pre-experiment-stage/"}, "date": "2027-01-01", "project": true}

## Define success without rewarding unnecessary taps

A shortcut team can maximize its click count by placing a large Continue button over the lesson. More clicks may reflect more friction. The decision owner needs a measure that tracks useful progress regardless of whether the learner used the shortcut, opened the outline or simply read the existing page.

A north star metric describes recurring value the product seeks to create. For this fictional reader, propose the weekly number of distinct learners who successfully return to meaningful study. It captures scale, but changes with the number of people who return. A controlled evaluation needs a companion rate with an explicit eligible denominator to distinguish reach from effectiveness.

## Write the metric contract

For the weekly indicator use the first eligible return for each enrolled learner within a Monday UTC week. For the experiment use just the first eligible return per learner over the entire enrollment period. A learner must return on the same device to a partially read chapter containing at least eight sections after a break of 24 through 720 hours. Determine eligibility before showing the experience.

Define success as at least 60 focused seconds in the intended section within the first 120 seconds of reopening. In this controlled exercise an assigned task establishes the intended section first. The experiment denominator includes every assigned eligible learner, even if no cue appears. An observed early exit is an unsuccessful attempt. An incomplete measurement is a data-quality problem and must be reported separately.

```math
\text{resume rate}=\frac{\text{eligible learners meeting the focused-time target}}{\text{all assigned eligible learners}}
```

The diagram separates intermediate behavior from the outcome. Wrong destinations and data integrity have their own limits. Never subtract them from success to form an opaque combined score.

```dot
"Eligible reopen" -> "Continue chosen" [label="diagnostic"]
"Eligible reopen" -> "Manual navigation" [label="also eligible"]
"Continue chosen" -> "Focused study" [label="check target"]
"Manual navigation" -> "Focused study" [label="same test"]
"Continue chosen" -> "Wrong destination" [label="guardrail"]
```

## Worked example

Five of eight fictional learners meet the target. Suppose four choose Continue, but only two of those four succeed. Three additional learners succeed using ordinary navigation. The overall rate is five of eight, or 62.5 percent. A clicks-only report would show four interactions and omit the manual successes.

If P6 records exactly sixty seconds, count success. If P6's timing record is missing, seven outcomes remain observed. Do not quietly switch the denominator to seven. Bound the rate by assigning the unknown first to failure and then to success.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/product-north-star` and add `resume.py` from `course/examples/_shared`. Use only the supplied synthetic case. No external packages or accounts are required. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
clicks 4 successes among clicks 2
complete (0.625, 0.625)
missing (0.5, 0.625)
```

## Reading the result

Missing P6 widens the possible rate from 50 to 62.5 percent. Record completeness by arm before interpreting any lift. Use a wrong-destination rate per assigned learner, watch deliberate review tasks and stop immediately on verified note loss or unauthorized disclosure. Preserve an accessible route to manual navigation.

A defined research task lets a moderator evaluate intent. A live reader cannot infer intent or comprehension reliably from visible time alone. Any proposed proxy requires validation and a separate privacy review.

## Interview questions

### Why have a weekly count and an experiment rate?

The count measures delivered value at scale. The rate compares assigned populations when their sizes differ. Label time windows so the two figures are never confused.

### Can a higher click-through rate coexist with worse study outcomes?

Extra taps, wrong jumps and confusing labels can all increase interaction. Compare the entire path and preserve outcomes from manual navigation.

### What if learners return several times during enrollment?

Keep the first eligible observation for the primary account-level test. Analyze later returns as a separate repeated-measures question with appropriate dependence handling.

## Revision

Define value, eligibility, outcome and window. Separate diagnostics from guardrails. Preserve the randomized denominator and bound incomplete measurements.
