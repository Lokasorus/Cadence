{"id": "analysis-guardrails", "p": "analysis", "g": "Data analysis", "module": "Analytics portfolio", "title": "Analyze an experiment with guardrails", "level": "Advanced", "tags": ["Write an experiment review that protects the failure metric", "Analytics portfolio"], "prerequisites": "Confidence intervals and a fixed-horizon experiment", "related": ["analysis-experiment", "analysis-impact"], "sources": {"Patterns of Trustworthy Experimentation: Pre-Experiment Stage - Microsoft Rese": "https://www.microsoft.com/en-us/research/group/experimentation-platform-exp/articles/patterns-of-trustworthy-experimentation-pre-experiment-stage/", "Patterns of Trustworthy Experimentation: During-Experiment Stage - Microsoft R": "https://www.microsoft.com/en-us/research/group/experimentation-platform-exp/articles/patterns-of-trustworthy-experimentation-during-experiment-stage/", "Patterns of Trustworthy Experimentation: Post-Experiment Stage - Microsoft Res": "https://www.microsoft.com/en-us/research/group/experimentation-platform-exp/articles/patterns-of-trustworthy-experimentation-post-experiment-stage/", "statsmodels.stats.proportion.confint_proportions_2indep — statsmodels 0.15.0": "https://www.statsmodels.org/stable/generated/statsmodels.stats.proportion.confint_proportions_2indep.html"}, "date": "2027-01-01", "project": true}

## Write an experiment review that protects the failure metric

A portfolio slide celebrates eighty additional activations but omits thirty more accounts with an onboarding error. The same learner can activate and encounter an error, so subtracting thirty from eighty does not give the number of users who benefited without harm. A review needs both marginal rates, their uncertainty and the overlap at account level.

The synthetic pilot assigns 2,000 accounts to a checklist and 2,000 to a guided session. Everyone has seven complete days. Activation means an accepted five-minute study event. Error means at least one onboarding error. The fixture fixes the marginal counts and generates account-level overlap for demonstration. The calculated overlap has no empirical meaning outside this exercise.

## Put the release criteria beside the results

The primary benefit must clear three percentage points at its lower 95 percent interval endpoint. The error increase must stay below one point at its upper endpoint. Use guided minus checklist throughout. Keep a separate exploratory count of accounts activating without any error. This new summary is useful for diagnosis, but it was not predeclared as a replacement for the release criteria.

The diagram splits the activated population into two disjoint groups. The difference between total errors and overlapping errors gives accounts who encountered an error without activating. A two-by-two table per arm prevents counting any person twice inside that table.

```dot
"Assigned accounts" -> "Activated" [label="yes"]
"Assigned accounts" -> "No activation" [label="no"]
"Activated" -> "Activated cleanly" [label="no error"]
"Activated" -> "Both outcomes" [label="error too"]
"No activation" -> "Inspect" [label="errors and other"]
```

## Worked example

The synthetic control records 820 activations and 40 errors. The guided arm records 900 activations and 70 errors. The difference in activation is 80 divided by 2,000, or four percentage points. The error increase is 30 divided by 2,000, or 1.5 percentage points.

If every error occurred among activated users, the two clean counts would be 780 and 830. If every error occurred outside activation, the clean counts would be 820 and 900. Both scenarios preserve the same reported marginal totals. Examine the joint records before writing a statement about clean completions.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-guardrails` and add `trial.py`, `effects.py` from `course/examples/_shared`. Use a fresh Python 3.12 environment. Install `python -m pip install numpy==2.5.4 scipy==1.18.1`. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
A clean 802 both 18 error alone 22
B clean 869 both 31 error alone 39
benefit floor 0.93% error ceiling 2.51% defer
empty or duplicate account
```

## Reading the result

The joint table tells us who had both outcomes during the window. It does not establish which came first. Request ordered timestamps before claiming that a particular error was recovered from. The interval endpoints in this review are marginal estimates under the independent-account model.

## Decision for the review meeting

Defer the guided expansion. The estimated benefit remains compatible with improvements below the target and the error ceiling exceeds tolerance. Investigate failure steps, compare instrumentation between arms and design a new trial after fixing reproducible defects. Keep the original result available to reviewers.

## Interview questions

### Why use a guardrail alongside the primary metric?

It protects a separate outcome that a favorable primary result might conceal. State its direction and tolerance before collecting data.

### Can clean activation replace the release rule?

It combines two behaviors and can hide an increase in errors among nonactivators. Review it as exploratory information unless a future protocol explicitly adopts it.

### What if an error prevents its own logging?

Recorded error rates could understate harm differentially. Compare independent service logs or test instrumentation with controlled failures. Hold the decision while measurement is unreliable.

## Revision

Reconcile marginal and joint counts. Test the exact thresholds. Keep exploratory indicators separate from release criteria. Explain both decision and next evidence.
