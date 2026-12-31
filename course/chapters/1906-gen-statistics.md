{"id": "gen-statistics", "p": "ai", "g": "Generative AI", "title": "Statistics", "level": "Beginner", "tags": ["Decide whether a retrieval improvement survives sampling uncertainty", "Mathematics"], "prerequisites": "Averages, probability and basic NumPy arrays", "related": ["gen-probability", "cosine"], "sources": {"Dive into Deep Learning · Probability and statistics": "https://d2l.ai/chapter_preliminaries/probability.html", "NumPy · Standard deviation": "https://numpy.org/doc/stable/reference/generated/numpy.std.html", "NumPy · Random generator": "https://numpy.org/doc/stable/reference/random/generator.html"}, "date": "2027-01-01", "module": "Mathematics"}

## Decide whether a retrieval improvement survives sampling uncertainty

A new retriever answers seven of ten questions correctly and the previous one answers six. The team wants to claim a ten-percentage-point improvement. That is the observed difference for these ten questions. Whether it generalizes depends on which questions were selected, how the answers were judged and whether the two systems were evaluated on comparable inputs.

A population is the set of cases we want to understand. A sample is the subset we actually observe. A statistic summarizes the sample. The mean locates its center while variance measures average squared deviation around that center. Standard deviation is the square root of variance and returns to the original measurement units. A small average latency can coexist with a few extremely slow queries, so report appropriate quantiles as well.

## Distinguish spread from precision

For n independent observations sampled from one population, the usual sample variance divides the squared deviations by n minus one. Estimating the mean from the sample removes one independent deviation because deviations around that mean sum to zero. The sample standard deviation estimates the spread of observations. The standard error of the mean estimates how much the mean itself would vary under repeated independent sampling.

```math
\bar x=\frac{1}{n}\sum_i x_i,\qquad
s^2=\frac{1}{n-1}\sum_i(x_i-\bar x)^2,\qquad
\widehat{SE}(\bar x)=\frac{s}{\sqrt n}
```

When both systems answer the same questions, keep them paired. For each question subtract the old success indicator from the new one. The possible differences are minus one for a regression, zero for agreement and plus one for an improvement. This also reveals how much changed beneath the headline average.

```dot
"Same ten questions" -> "Old predictions"
"Same ten questions" -> "New predictions"
"Old predictions" -> "Paired differences"
"New predictions" -> "Paired differences"
"Paired differences" -> "Estimate uncertainty"
```

## Worked example

Suppose five questions stay correct, two stay wrong, two improve and one regresses. The difference vector contains seven zeros, two ones and one minus one. Its sum is one and its mean is 0.1. The sum of squared differences before centering is three. Subtracting ten times the squared mean leaves 2.9. Dividing by nine gives sample variance around 0.3222. Its square root is about 0.568. The estimated standard error is about 0.180.

An informal two-standard-error band extends well beyond zero in both directions. With ten discrete observations a normal approximation can be unreliable. The program instead resamples question indices with replacement and recalculates the paired mean for each resample. This percentile bootstrap is an illustration of uncertainty for a small dataset, not a guarantee of exact coverage.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Save as `gen-statistics.py` and run `python gen-statistics.py` with Python 3.11 or newer.

```python
import numpy as np

old = np.array([1, 1, 1, 1, 1, 0, 0, 0, 0, 1])
new = np.array([1, 1, 1, 1, 1, 0, 0, 1, 1, 0])
assert old.shape == new.shape and len(old) > 1
difference = new - old
mean = difference.mean()
sample_sd = difference.std(ddof=1)
se = sample_sd / np.sqrt(len(difference))
print("accuracy", float(old.mean()), float(new.mean()))
print("difference and SE", round(float(mean), 3), round(float(se), 3))
np.testing.assert_allclose(sample_sd**2, 2.9 / 9)

rng = np.random.default_rng(9)
ids = rng.integers(0, len(old), size=(10000, len(old)))
paired = difference[ids].mean(axis=1)
np.testing.assert_allclose(paired, (new[ids] - old[ids]).mean(axis=1))
low, high = np.quantile(paired, [0.025, 0.975])
assert low < 0 < high
print("bootstrap includes zero")
print("wins and losses", int((difference > 0).sum()), int((difference < 0).sum()))
```

```text
accuracy 0.6 0.7
difference and SE 0.1 0.18
bootstrap includes zero
wins and losses 2 1
```

## Reading the result

The first line reproduces the two accuracies. Their difference is smaller than its estimated standard error. The resampled interval includes potential regressions. This does not establish equality. A reasonable next step is to review the three changed responses and collect more independent questions before committing to a broad performance claim.

## Build a defensible evaluation set

If 100 paraphrases came from one document, treating them as 100 independent cases can understate uncertainty. Split by document or user when that is the unit of generalization and resample entire groups. Use an evaluation rubric, retain representative difficult examples and keep the final test set separate from prompt tuning. Scrub private questions before sharing results.

Computing mean and variance needs linear work. B bootstrap rounds over n observations cost O(Bn) work and the vectorized program allocates O(Bn) indices. Large studies can process rounds in chunks. Track latency, cost and harmful regressions alongside mean quality. A small gain in the aggregate can conceal a substantial loss in a minority domain.

## Interview questions

### Why does NumPy's default standard deviation differ from this example?

Its default uses a divisor of n. Setting ddof to one changes the variance divisor to n minus one for the sample variance estimate.

### Why resample paired differences instead of two independent score arrays?

The same question can be hard for both systems. Resampling the question once preserves that shared difficulty and measures variability in their difference.

### Does collecting more examples remove selection bias?

More data can narrow uncertainty around the wrong population. A representative sampling strategy and independent evaluation are needed before interpreting a narrow interval.

## Revision

Record the sampling unit, preserve pairing and distinguish observation spread from uncertainty in the mean. Inspect regressions and representativeness before believing a headline score.
