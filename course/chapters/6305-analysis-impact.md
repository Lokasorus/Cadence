{"id": "analysis-impact", "p": "analysis", "g": "Data analysis", "module": "Statistics and experiments", "title": "Effect sizes and practical significance", "level": "Intermediate", "tags": ["Translate a four-point lift into a decision range", "Statistics and experiments"], "prerequisites": "Proportion intervals and significance tests", "related": ["analysis-hypothesis", "analysis-interval"], "sources": {"7.3.3. How can we determine whether two processes produce the same proportion ": "https://www.itl.nist.gov/div898/handbook/prc/section3/prc33.htm", "scipy.stats.norm — SciPy v1.18.0 Manual": "https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.norm.html", "Patterns of Trustworthy Experimentation: Pre-Experiment Stage - Microsoft Rese": "https://www.microsoft.com/en-us/research/group/experimentation-platform-exp/articles/patterns-of-trustworthy-experimentation-pre-experiment-stage/", "7.2.4.1. Confidence intervals": "https://www.itl.nist.gov/div898/handbook/prc/section2/prc241.htm", "statsmodels.stats.proportion.confint_proportions_2indep — statsmodels 0.15.0": "https://www.statsmodels.org/stable/generated/statsmodels.stats.proportion.confint_proportions_2indep.html"}, "date": "2027-01-01", "project": true}

## Translate a four-point lift into a decision range

The onboarding team announces a 9.76 percent improvement. Another team reports four percentage points. Both used the same synthetic study. An executive reads the larger number as nearly ten more activations per hundred accounts. The ambiguity matters when deciding whether a feature is worth its ongoing engineering and support costs.

An effect size describes how far groups differ. The absolute risk difference subtracts the control rate from the treatment rate. Relative lift divides that difference by the control rate. Absolute changes translate directly into additional outcomes for a fixed number of eligible accounts. Relative lift describes proportional change against a baseline and becomes unstable when that baseline is very small.

## Put a threshold in the same units

Suppose a team agreed that a sustained increase of at least three percentage points would justify the extra work. This is a fictional planning threshold. Estimate the difference and a two-sided 95 percent interval. Use each arm's observed variance separately because the interval describes a range of possible differences without imposing equality. The large-sample approximation assumes independent accounts and adequate successes and failures in each arm.

```math
SE(\hat p_B-\hat p_A)=\sqrt{\frac{\hat p_A(1-\hat p_A)}{n_A}+\frac{\hat p_B(1-\hat p_B)}{n_B}}
```

The diagram separates a change in probability from a projection under a hypothetical rollout volume. The projection inherits the interval and assumes future eligible accounts respond like those in the experiment.

```dot
"41 to 45 percent" -> "4 percentage points" [label="subtract"]
"4 percentage points" -> "9.76 percent lift" [label="divide by 0.41"]
"4 percentage points" -> "400 per 10000" [label="multiply volume"]
"400 per 10000" -> "Check uncertainty" [label="target 300"]
```

## Worked example

The checklist arm has 820 activations among 2,000 and the guided arm has 900 among 2,000. Their absolute difference is 0.04. Dividing by 0.41 gives about 0.09756. A hypothetical 10,000 eligible users would yield about 400 additional activations at the point estimate.

The standard error is about 0.01564. Adding and subtracting 1.96 times that estimate gives roughly 0.00934 to 0.07066. On the 10,000-user scale that is about 93 to 707 additional activations. The range excludes zero yet includes effects below the required 300. A policy requiring the lower endpoint to exceed that target would withhold approval.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-impact` and add `trial.py`, `effects.py` from `course/examples/_shared`. Use a fresh Python 3.12 environment. Install `python -m pip install numpy==2.5.4 scipy==1.18.1`. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
absolute 4.00 pp relative 9.76%
per 10000 [400, 93, 707]
0.5% clear
3.0% uncertain
8.0% below
invalid alpha
```

## Reading the result

The three candidate thresholds illustrate how decisions depend on the adopted objective. They are a sensitivity analysis. Choosing a cheaper threshold after observing the result would no longer represent the original rule. Record the original threshold, the interval and any additional costs explicitly.

The interval quantifies uncertainty in an estimated rate difference under the model. It does not predict the exact count in a future cohort. Changing audience, eligibility or follow-up adds uncertainty outside this calculation.

## Interview questions

### When should you lead with percentage points?

Use them for changes between probabilities and expected additional outcomes. Include the baseline so a relative improvement can be reconstructed.

### What if the control group has zero activations?

Relative lift is undefined. Report the observed absolute difference and use an interval suitable for boundary counts instead of the large-sample approximation.

### Can a statistically detectable improvement still justify deferral?

Yes. Effects below the practical floor remain plausible, operating costs may outweigh gains or a safety metric may deteriorate. Apply the criteria agreed before the analysis.

## Revision

State baseline and units. Convert the interval as well as the point estimate. Keep practical thresholds distinct from statistical thresholds.
