{"id": "product-regression", "p": "product", "g": "Product management", "module": "Delivery and product decisions", "title": "Investigate a metric regression", "level": "Advanced", "tags": ["Trace an increase in wrong destinations to its source", "Delivery and product decisions"], "prerequisites": "Weighted averages, measurement contracts and randomized comparisons", "related": ["product-measurement", "product-experiment", "product-rollout"], "sources": {"Patterns of Trustworthy Experimentation: During-Experiment Stage - Microsoft R": "https://www.microsoft.com/en-us/research/group/experimentation-platform-exp/articles/patterns-of-trustworthy-experimentation-during-experiment-stage/", "Diagnosing Sample Ratio Mismatch in A/B Testing - Microsoft Research": "https://www.microsoft.com/en-us/research/group/experimentation-platform-exp/articles/diagnosing-sample-ratio-mismatch-in-a-b-testing/", "Amplitude · Create a tracking plan": "https://amplitude.com/docs/data/create-tracking-plan", "How to set performance metrics for your service - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/measuring-success/how-to-set-performance-metrics-for-your-service"}, "date": "2027-01-01", "project": true}

## Trace an increase in wrong destinations to its source

The fictional experiment reports 24 wrong first destinations with the cue and 12 with ordinary reading. A colleague says that treatment must have enrolled more learners whose chapters were edited. Another suspects duplicate uploads. Both are testable explanations. Neither follows from the dashboard alone.

A regression is a deterioration relative to a defined comparison. Start by specifying direction, affected population, time and user harm. Here the incident is an increase of 12 wrong first landings per 2,000 assigned learners over four weeks. A learner can still meet the focused-time target after correcting a wrong jump. The two metrics answer different questions.

## A diagnostic sequence

**Contain.** Hold the proposed expansion, preserve ordinary navigation and check independently for journal loss or disclosure. Escalate those immediately. Keep the candidate version and approved aggregate report available without retaining private lesson content.

**Validate.** Compare distinct assignment counts against the sealed schedule. Reconcile missing observations, schema versions, the first-navigation definition and repeated deliveries. Verify that both moderators classify manual navigation identically. An event collected only when Continue appears cannot measure wrong destinations in the ordinary arm.

**Decompose.** For this fabricated diagnostic exercise, use a separate approved aggregate table grouped by whether content changed before the task. The condition was fixed before assignment. Do not silently add a revision identifier to the study export. Check that subgroup counts sum back to the primary result.

**Reproduce.** In a disposable fixture open a matching chapter, change its revision while the title is visible and activate Continue. Expect ordinary navigation. Compare with a return that was already stale before opening. These paths exercise different checks. Neither test alone explains what the learners intended.

The diagram shows two independent ways to create a suspicious rate. Validate the measurement before choosing a software fix.

```dot
"Wrong rate rises" -> "Audit roster" [label="count once"]
"Audit roster" -> "Correct report" [label="duplicate"]
"Audit roster" -> "Split by revision" [label="reconciled"]
"Split by revision" -> "Compare mix" [label="group sizes"]
"Split by revision" -> "Reproduce" [label="within group"]
```

## Worked example

Both arms have 1,600 unchanged tasks with eight errors, or 0.5 percent. The remaining 400 changed tasks have four errors in A and sixteen in B. Their rates are one and four percent. Multiplying that three-point gap by the 20 percent group weight accounts for the entire 0.6-point overall difference.

```math
\Delta=\sum_g w_g(p_{B,g}-p_{A,g})
```

This shortcut assumes identical group weights. If the treatment mix changes, applying control weights gives a standardized comparison. Preserve the observed overall result alongside it.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/product-regression` and add `release.py` from `course/examples/_shared`. Use only the supplied synthetic case. No external packages or accounts are required. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
points {'same': 0.0, 'changed': 0.6}
mix only 0.1
assignment or error totals disagree
```

## Reading the result

An extra error breaks reconciliation and should send the analyst back to the source. In the mix-only alternative, the observed rate rises by 0.1 points even though each within-group rate stays unchanged. That alternative cannot explain the original equal-weight table.

The small changed group warrants investigation. Post hoc slicing can find apparently large differences by chance. Test the stale-location hypothesis on fixtures and define a prospective comparison before claiming a mechanism. A changed chapter might also make the outline harder to use.

## Interview questions

### Why count per assigned learner?

Counting per click would exclude manual users and alter the denominator when the cue changes click frequency.

### What if one group has no treatment observations?

Its treatment rate is undefined. Report the missing overlap and avoid filling it with zero to force a standardized comparison.

### Would removing changed chapters justify shipping?

That changes eligibility after seeing the result. Evaluate a restricted proposal separately and preserve the failed decision for the original audience.

## Revision

Contain harm, reconcile totals, distinguish mix from within-group change and design a reproduction that could disprove the leading hypothesis.
