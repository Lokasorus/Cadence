{"id": "analysis-hypothesis", "p": "analysis", "g": "Data analysis", "module": "Statistics and experiments", "title": "Hypothesis tests and interpretation", "level": "Intermediate", "tags": ["Test whether the activation gap is compatible with equal rates", "Statistics and experiments"], "prerequisites": "Binomial outcomes, normal scores and confidence intervals", "related": ["analysis-interval", "analysis-probability"], "sources": {"7.3.3. How can we determine whether two processes produce the same proportion ": "https://www.itl.nist.gov/div898/handbook/prc/section3/prc33.htm", "scipy.stats.norm — SciPy v1.18.0 Manual": "https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.norm.html", "binomtest — SciPy v1.18.0 Manual": "https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.binomtest.html", "Patterns of Trustworthy Experimentation: Pre-Experiment Stage - Microsoft Rese": "https://www.microsoft.com/en-us/research/group/experimentation-platform-exp/articles/patterns-of-trustworthy-experimentation-pre-experiment-stage/", "statsmodels.stats.proportion.proportions_ztest — statsmodels 0.15.0": "https://www.statsmodels.org/stable/generated/statsmodels.stats.proportion.proportions_ztest.html"}, "date": "2027-01-01", "project": true}

## Test whether the activation gap is compatible with equal rates

A synthetic onboarding experiment records 820 activations among 2,000 checklist accounts and 900 among 2,000 guided accounts. The observed difference is four percentage points. The product owner asks whether that gap could arise through sampling variation if both experiences had the same activation probability.

A null hypothesis specifies a model to test. Here it says the two population rates are equal. The two-sided alternative permits improvement or deterioration. Select the outcome, comparison, planned stopping point and significance threshold before inspecting results. This teaching exercise treats the fixed synthetic margins as if they came from independent users in a fixed-horizon experiment with complete seven-day follow-up.

## Compute uncertainty under the null

Under equality the common probability is unknown. Estimate it by pooling successes across both groups. Use that estimate to compute the expected spread of the difference. The test statistic measures the observed gap in those null-standard-error units. With large expected success and failure counts in both arms, a standard normal reference provides an approximation.

```math
z=\frac{\hat p_B-\hat p_A}
{\sqrt{\hat p_0(1-\hat p_0)(1/n_A+1/n_B)}}
```

The diagram distinguishes the observed difference in the numerator from the pooled variance used in the denominator. Pooling the two observed rates before subtracting them would erase the effect being tested.

```dot
"820 of 2000" -> "Gap 0.04" [label="control"]
"900 of 2000" -> "Gap 0.04" [label="guided"]
"1720 of 4000" -> "Null SE" [label="pooled 0.43"]
"Gap 0.04" -> "Two-sided test" [label="divide"]
"Null SE" -> "Two-sided test" [label="scale"]
```

## Worked example

The pooled rate is 1,720 divided by 4,000, or 0.43. The null standard error is about 0.01566. Dividing 0.04 by this quantity gives about 2.55. The probability in both normal tails beyond that magnitude is approximately 0.0106. At a predeclared 0.05 threshold the test rejects equality. At 0.01 it would not.

The p-value is a probability of a result at least this extreme under the null model and the testing procedure. It is neither the probability that equality is true nor the probability that a rollout will succeed. A practical threshold and safety checks still matter.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-hypothesis` and add `trial.py` from `course/examples/_shared`. Use a fresh Python 3.12 environment. Install `python -m pip install numpy==2.5.4 scipy==1.18.1`. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
z 2.5550 p 0.010619
reject at .05 True at .01 False
review sparse counts
```

## Reading the result

Swapping the two arms reverses the statistic and leaves the two-sided probability unchanged. The sparse-data guard is a conservative teaching rule. For very small independent groups consider an exact test appropriate to the sampling design. Repeated inspections or selecting a favorable metric after looking can invalidate the nominal error rate.

A real launch review would first check randomization, outcome logging and differential attrition. An apparently precise effect can arise from missing control outcomes.

## Interview questions

### Why use a pooled rate?

The null imposes one common probability. For an interval around the observed difference we can estimate each arm's variance separately because equality is no longer imposed.

### Does failure to reject show equivalence?

A low-powered experiment can miss important differences. Define an acceptable equivalence margin and use a design that tests it explicitly.

### Can we choose a one-sided test after seeing an increase?

Choosing the favorable direction after looking changes the false-positive rate. Commit to the direction in advance and keep separate monitoring for harm.

## Revision

State the null and alternative before looking. Pool under equality. Report the effect and p-value together, then check design validity and practical consequences.
