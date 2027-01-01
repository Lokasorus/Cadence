{"id": "analysis-interval", "p": "analysis", "g": "Data analysis", "module": "Statistics and experiments", "title": "Standard error and confidence intervals", "level": "Intermediate", "tags": ["Put uncertainty around an activation rate", "Statistics and experiments"], "prerequisites": "Sample proportions and standard deviation", "related": ["analysis-probability", "analysis-spread"], "sources": {"binomtest — SciPy v1.18.0 Manual": "https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.binomtest.html", "7.2.4.1. Confidence intervals": "https://www.itl.nist.gov/div898/handbook/prc/section2/prc241.htm", "1.3.5.2. Confidence Limits for the Mean": "https://www.itl.nist.gov/div898/handbook/eda/section3/eda352.htm", "scipy.stats.norm — SciPy v1.18.0 Manual": "https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.norm.html"}, "date": "2027-01-01", "project": true}

## Put uncertainty around an activation rate

A rollout proposal treats 41 percent activation as a fixed property of onboarding. That rate came from 820 successes among 2,000 assigned accounts. Even if the measurement process is flawless, another sample could yield a different proportion. A useful report describes the observed estimate, the population it targets and the precision supported by the design.

The standard deviation describes variation among observations. The standard error describes how an estimator varies over repeated samples. For independent binary outcomes with a common probability p, the variance of a single outcome is p times one minus p. Averaging n independent observations divides that variance by n. Substituting the observed proportion gives an estimated standard error.

```math
\widehat{SE}(\hat p)=\sqrt{\frac{\hat p(1-\hat p)}{n}}
```

## Introduce a separate synthetic pilot

The supplied generator creates 4,000 fictitious accounts in two equal arms. A gets a checklist and B a guided first session. Activation means recording a five-minute study event within seven days of assignment. Every account has complete follow-up. The error flag records at least one onboarding error during that window. The generator fixes outcome totals for teaching. The intervals illustrate how one would analyze independent observations from a real sampling process.

The diagram narrows from assigned accounts to the baseline arm. Keep every account in that arm, including those who never opened a lesson.

```dot
"4000 assigned" -> "2000 checklist" [label="arm A"]
"2000 checklist" -> "820 activated" [label="7 days"]
"2000 checklist" -> "1180 others" [label="same window"]
"820 activated" -> "41 percent" [label="divide by 2000"]
```

## Worked example

The baseline estimate is 820 divided by 2,000. Its estimated standard error is the square root of 0.41 times 0.59 divided by 2,000, about 0.011, or 1.1 percentage points. A symmetric normal approximation adds and subtracts about 1.96 standard errors for a nominal 95 percent interval.

A Wilson interval instead considers which candidate probabilities are consistent with a score test using each candidate's own variance. It stays within the probability scale and behaves more sensibly near the boundaries. Here its endpoints are approximately 38.86 and 43.17 percent. The two methods agree closely on this large central sample.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-interval` and add `trial.py` from `course/examples/_shared`. Use a fresh Python 3.12 environment. Install `python -m pip install numpy==2.5.4 scipy==1.18.1`. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
820 2000 SE 0.0110 normal 0.3884 0.4316 Wilson 0.3886 0.4317
0 10 SE 0.0000 normal 0.0000 0.0000 Wilson 0.0000 0.2775
invalid sample
```

## Reading the result

Zero successes in ten trials produces a zero plug-in standard error. The symmetric approximation collapses to zero width despite substantial uncertainty. The Wilson upper endpoint remains positive. An empty denominator has no observed proportion at all, so the function refuses to compute it.

A nominal 95 percent confidence procedure aims to cover the fixed population parameter in about 95 percent of repeated samples under its assumptions. It does not attach a 95 percent probability to that fixed parameter after one interval has been calculated. Coverage can differ with discrete outcomes or a misspecified design.

## Interview questions

### What happens if sample size quadruples?

At the same underlying rate the standard error halves. Recruiting more correlated sessions from existing accounts does not provide the same gain as independent accounts.

### Can a narrow interval repair selection bias?

It describes sampling uncertainty under the design. A systematically excluded group can leave a precise estimate of the wrong population. Audit recruitment separately.

### Should we compare the two arms by checking interval overlap?

Estimate the difference and its standard error directly. The uncertainty of a difference depends on the design, including any pairing or shared clusters.

## Revision

Distinguish outcome spread from estimator precision. State the observation unit and time window. Check boundary behavior and interpret coverage over repeated samples.
