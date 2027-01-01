{"id": "analysis-experiment", "p": "analysis", "g": "Data analysis", "module": "Statistics and experiments", "title": "Analyze a controlled onboarding experiment", "level": "Advanced", "tags": ["Decide whether guided onboarding should expand", "Statistics and experiments"], "prerequisites": "Randomization, confidence intervals and guardrails", "related": ["analysis-allocation", "analysis-impact", "analysis-multiplicity"], "sources": {"Patterns of Trustworthy Experimentation: Pre-Experiment Stage - Microsoft Rese": "https://www.microsoft.com/en-us/research/group/experimentation-platform-exp/articles/patterns-of-trustworthy-experimentation-pre-experiment-stage/", "Patterns of Trustworthy Experimentation: During-Experiment Stage - Microsoft R": "https://www.microsoft.com/en-us/research/group/experimentation-platform-exp/articles/patterns-of-trustworthy-experimentation-during-experiment-stage/", "Patterns of Trustworthy Experimentation: Post-Experiment Stage - Microsoft Res": "https://www.microsoft.com/en-us/research/group/experimentation-platform-exp/articles/patterns-of-trustworthy-experimentation-post-experiment-stage/", "Diagnosing Sample Ratio Mismatch in A/B Testing - Microsoft Research": "https://www.microsoft.com/en-us/research/group/experimentation-platform-exp/articles/diagnosing-sample-ratio-mismatch-in-a-b-testing/", "statsmodels.stats.proportion.confint_proportions_2indep — statsmodels 0.15.0": "https://www.statsmodels.org/stable/generated/statsmodels.stats.proportion.confint_proportions_2indep.html"}, "date": "2027-01-01", "project": true}

## Decide whether guided onboarding should expand

The hypothetical Cadence team tested a guided first session against a standard checklist. Activation improved, but support reports more errors. The decision is whether to expand the guided flow. A credible review begins with the release criteria and data checks before interpreting either metric.

The synthetic fixture fixes the outcome totals and shuffles account identifiers using seed 42. It illustrates a completed test with exactly 2,000 accounts per arm and seven full days of observation for everyone. Each account contributes one binary activation flag and one binary error flag. The flags can both be true. An account may encounter an error, recover and finish a study session. The example provides no real product evidence.

## Apply the agreed review policy

Include all assigned accounts under their original arm. Activation means at least one accepted five-minute study event in seven days. The guardrail records at least one onboarding error over the same horizon. Verify the roster against an independent assignment snapshot before aggregating. Hold the report on duplicate IDs, changed assignments or missing outcomes.

For this exercise require the lower endpoint of the activation difference interval to exceed three percentage points. Require the upper endpoint of the added error rate to be below one percentage point. Both comparisons use treatment minus control. The intervals are individual two-sided 95 percent large-sample intervals. They do not constitute a simultaneous 95 percent claim about both endpoints.

The diagram shows an all-conditions release rule. An improvement in one outcome cannot override uncertain safety or incomplete measurement.

```dot
"Assignment audit" -> "Activation" [label="complete"]
"Assignment audit" -> "Errors" [label="complete"]
"Activation" -> "Hold" [label="lower bound below 3 pp"]
"Errors" -> "Hold" [label="upper bound above 1 pp"]
"Hold" -> "Investigate" [label="reproduce failures"]
```

## Worked example

The baseline activation rate is 820 divided by 2,000, or 41 percent. Guided activation is 900 divided by 2,000, or 45 percent. The absolute difference is four points. The approximate interval runs from 0.93 to 7.07 points. An improvement below three points remains plausible.

The checklist records 40 accounts with errors and the guided flow records 70. Divide each by 2,000 to get 2 and 3.5 percent. The increase is 1.5 points. Its approximate interval runs from 0.49 to 2.51 points. The point estimate alone exceeds the planned tolerance, and the interval cannot rule out even more harm.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-experiment` and add `trial.py`, `effects.py` from `course/examples/_shared`. Use a fresh Python 3.12 environment. Install `python -m pip install numpy==2.5.4 scipy==1.18.1`. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
activated [(820, 2000), (900, 2000)] 4.00 pp [0.93, 7.07]
error [(40, 2000), (70, 2000)] 1.50 pp [0.49, 2.51]
decision hold
assignment mismatch
assignment mismatch
check assignment and outcome
```

## Reading the result

The audit uses a frozen copy of the generated assignment roster. For a real experiment obtain that roster from the assignment system rather than reconstructing it from observed users. Rejecting malformed records prevents a silent change in the population after randomization.

## Decision memo

Defer expansion. Reproduce the guided-flow errors by client version and step, verify that both arms log failures equally and correct the flow before a new randomized test. Plan sample size against the practical margin and the error tolerance. Preserve the current results and report any revised rule as a new decision policy.

## Interview questions

### Why keep accounts that never activated?

Assignment defines the comparison population. Restricting it to successful users removes the failures the experiment was designed to measure.

### Does the error interval prove the increase exceeds one point?

Its lower endpoint is below one. The report cannot establish that stronger claim. The policy requires evidence that the increase stays below one, which the upper endpoint fails.

### What if activation clears the threshold in a larger follow-up?

Reevaluate every gate using the predeclared horizon. Expansion still requires acceptable error risk and valid measurement. Additional sample size cannot cure systematic underreporting.

## Revision

Audit assignments first. Preserve the assigned denominator. Interpret benefit and harm in the same units. Record a decision and what would change it.
