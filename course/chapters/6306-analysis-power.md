{"id": "analysis-power", "p": "analysis", "g": "Data analysis", "module": "Statistics and experiments", "title": "Power and minimum detectable effects", "level": "Advanced", "tags": ["Estimate how many accounts a four-point effect requires", "Statistics and experiments"], "prerequisites": "Normal quantiles, test errors and absolute lifts", "related": ["analysis-impact", "analysis-hypothesis"], "sources": {"scipy.stats.norm — SciPy v1.18.0 Manual": "https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.norm.html", "7.2.2.2. Sample sizes required": "https://www.itl.nist.gov/div898/handbook/prc/section2/prc222.htm", "power — SciPy v1.18.0 Manual": "https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.power.html", "Patterns of Trustworthy Experimentation: Pre-Experiment Stage - Microsoft Rese": "https://www.microsoft.com/en-us/research/group/experimentation-platform-exp/articles/patterns-of-trustworthy-experimentation-pre-experiment-stage/", "statsmodels.stats.proportion.samplesize_proportions_2indep_onetail — statsmode": "https://www.statsmodels.org/stable/generated/statsmodels.stats.proportion.samplesize_proportions_2indep_onetail.html", "statsmodels.stats.proportion.power_proportions_2indep — statsmodels 0.15.0": "https://www.statsmodels.org/stable/generated/statsmodels.stats.proportion.power_proportions_2indep.html"}, "date": "2027-01-01", "project": true}

## Estimate how many accounts a four-point effect requires

An engineering team can recruit four thousand accounts for a two-arm test. Someone promises that the experiment will detect a four-point improvement. The promise hides several assumptions. Detection depends on the baseline rate, the true effect, the sampling plan, the permitted false-positive rate and the decision rule.

Power is the probability that a specified test rejects its null hypothesis when a particular alternative is true. A Type I error is rejecting a true null. A Type II error is failing to reject under the specified alternative. Targeting 80 percent power accepts about a one-in-five chance of missing that alternative under the planning model.

## Work backwards from the decision

Plan a fixed-horizon, two-sided comparison at significance level 0.05 with equal independent arms. Assume the control activates at 0.41 and a meaningful candidate alternative is 0.45. The minimum detectable effect for a fixed design is the effect magnitude that reaches the chosen power. A business threshold is the smallest improvement worth pursuing. Compare the two before launch.

Let m be the average of the two planned proportions. The first term below pays for the null critical boundary. The second term allows for variation under the proposed alternative. This is a normal approximation without continuity correction. Round the final per-arm count upward.

```math
n \approx \frac{(z_{1-\alpha/2}\sqrt{2m(1-m)}+z_{1-\beta}\sqrt{p_A(1-p_A)+p_B(1-p_B)})^2}{(p_B-p_A)^2}
```

The diagram shows how recruitment relates to analyzable outcomes. Extra invitations can compensate for a lower expected enrollment rate. They cannot repair systematic loss after assignment.

```dot
"Baseline 41 percent" -> "Power model" [label="target 45"]
"Power model" -> "2404 per arm" [label="80 percent"]
"2404 per arm" -> "4808 enrolled" [label="equal groups"]
"4808 enrolled" -> "6010 invited" [label="80 percent enroll"]
```

## Worked example

For a four-point difference the average planned probability is 0.43. The critical quantiles are about 1.96 and 0.842. The formula yields 2,403.52 accounts per arm, rounded to 2,404. That is 4,808 enrolled accounts in total. At an expected 80 percent enrollment rate, invite about 6,010. Enrollment itself varies, so that invitation count is a planning estimate.

For a three-point improvement from 41 to 44 percent, the required size rises to 4,262 per arm. Halving the four-point gap to two points requires 9,559 per arm, nearly four times as many.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-power` and add `trial.py` from `course/examples/_shared`. Use a fresh Python 3.12 environment. Install `python -m pip install numpy==2.5.4 scipy==1.18.1`. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
45% 2404
44% 4262
43% 9559
invitations 6010
check design inputs
```

## Reading the result

The synthetic pilot has only 2,000 per arm. It falls short of the prospective plan for a four-point effect. That does not contradict the observed small p-value. Power describes performance across hypothetical repetitions. A smaller experiment can still produce a detectable result.

For rare outcomes, clustering, unequal allocation or sequential monitoring, redesign the calculation. To establish that an effect exceeds a positive practical floor, plan against that margin explicitly. This formula tests equality against a nonzero alternative.

## Interview questions

### Why does halving the effect roughly quadruple sample size?

The squared gap is in the denominator, while the variance terms change relatively little near this baseline. Near a boundary verify the approximation.

### Does 80 percent power imply an 80 percent chance that a positive result is true?

It conditions on a specified real effect. Interpreting a reported positive also depends on prior plausibility, the testing process and false positives.

### What if traffic cannot support the required size?

Extend enrollment before starting, improve measurement precision or accept a larger detectable gap and state what remains unresolved. Avoid stopping opportunistically when the result first looks favorable.

## Revision

Set the alternative, significance level and power before enrollment. Distinguish per-arm from total counts. Round upward and revisit assumptions when allocation changes.
