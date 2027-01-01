{"id": "analysis-spread", "p": "analysis", "g": "Data analysis", "module": "Statistics and experiments", "title": "Mean median spread and percentiles", "level": "Beginner", "tags": ["Explain why the typical timer depends on the question", "Statistics and experiments"], "prerequisites": "Sorted observations and basic arithmetic", "related": ["analysis-outliers", "analysis-numpy"], "sources": {"numpy.percentile — NumPy v2.5 Manual": "https://numpy.org/doc/stable/reference/generated/numpy.percentile.html", "numpy.std — NumPy v2.5 Manual": "https://numpy.org/doc/stable/reference/generated/numpy.std.html", "statistics — Mathematical statistics functions — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/statistics.html"}, "date": "2027-01-01", "project": true}

## Explain why the typical timer depends on the question

A designer wants to know how long a standard study session lasts. An infrastructure engineer wants to estimate total timer occupancy. Both ask for an average. A middle observation describes what a learner might encounter in the center of the distribution. An arithmetic mean also preserves the total when multiplied by the number of observations. They answer different questions when durations are uneven.

The mean divides the sum by the number of observations. The median splits ordered values into lower and upper halves. A percentile describes a location in the ordered data relative to a chosen proportion. With a finite sample, software needs a convention for positions that fall between observations. Specify that convention when comparing two dashboards.

## Report spread in the same units

The interquartile range subtracts the 25th percentile from the 75th. It describes the width of the middle half of the distribution. Standard deviation takes a square root of an average squared distance from the mean, restoring the original unit of seconds. Divide by n when summarizing the file as the whole population of interest. Dividing by n minus one gives the usual sample variance estimator under independent sampling assumptions.

```math
s=\sqrt{\frac{\sum_{i=1}^{n}(x_i-\bar{x})^2}{n-1}}
```

The diagram follows two paths through the same sixteen accepted measurements. The ordered path describes typical values and tails. The sum path supports workload arithmetic.

```dot
"16 durations" -> "6790 seconds" [label="sum"]
"6790 seconds" -> "424.375" [label="mean"]
"16 durations" -> "360 and 420" [label="middle pair"]
"360 and 420" -> "390" [label="median"]
```

## Worked example

The middle two sorted values are 360 and 420. Their average is 390 seconds. The mean is 6,790 divided by sixteen, or 424.375 seconds. With linear interpolation the 90th percentile lies at zero-based position 0.9 times fifteen, or 13.5. The neighboring values are 650 and 720, producing 685 seconds.

The lower quartile is 299.75 and the upper quartile is 600. Their difference is 300.25 seconds. None of these decimal values implies the client measured fractions of a second. Interpolation and arithmetic can create fractional summaries from integer inputs.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-spread` and add `study.py`, `clean.py` from `course/examples/_shared`. Use a fresh Python 3.12 environment. Install `python -m pip install numpy==2.5.4`. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
mean 424.375 percentiles [299.75, 390.0, 600.0, 685.0, 765.0]
IQR 300.25 SD 217.57 sample SD 224.71
bad timer 5481.76 420.0
```

## Reading the result

The deliberately corrupted copy adds a day-long timer. Its mean jumps past five thousand seconds while the median moves to 420. The median's stability does not validate the bad record. Preserve the quality rule and report the exception separately.

Several observations come from the same learner. These summaries describe events. To describe a typical learner, first calculate one appropriate value per learner. Changing the denominator in the variance formula cannot correct dependence between repeated observations.

## Interview questions

### Is 685 an observed duration?

It is the interpolated 90th percentile here. If operations needs an actual observed threshold, agree on a discrete percentile method and document it.

### Why does a one-element sample lack a sample standard deviation?

Estimating the mean leaves no residual degrees of freedom. The descriptive population spread of one recorded value is zero, which answers a different question.

### Can the median estimate server occupancy?

Multiplying it by volume generally fails to reconstruct total seconds. Use the mean for additive demand, then examine concurrency, peaks and the upper tail for capacity planning.

## Revision

Name the observation unit and percentile convention. Report center and spread together. Separate descriptive summaries from sampling assumptions.
