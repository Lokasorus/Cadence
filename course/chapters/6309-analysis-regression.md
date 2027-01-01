{"id": "analysis-regression", "p": "analysis", "g": "Data analysis", "module": "Statistics and experiments", "title": "Correlation regression and confounding", "level": "Intermediate", "tags": ["Explain a positive trend that reverses within each group", "Statistics and experiments"], "prerequisites": "Means, differences and scatter plots", "related": ["analysis-sampling", "analysis-impact"], "sources": {"linregress — SciPy v1.18.0 Manual": "https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.linregress.html", "pearsonr — SciPy v1.18.0 Manual": "https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.pearsonr.html", "1.3.3.26. Scatter Plot": "https://www.itl.nist.gov/div898/handbook/eda/section3/eda33q.htm"}, "date": "2027-01-01", "project": true}

## Explain a positive trend that reverses within each group

A study app observes that learners who use more hints finish more exercises. A designer proposes displaying extra hints automatically. The scatter plot slopes upward, but the learners taking longer practice sets have more opportunities both to request hints and to finish exercises. An association in the combined data can reflect which assignments learners received.

Pearson correlation summarizes the direction and strength of a linear relationship on a scale from minus one to one when both variables vary. A simple least-squares regression chooses a line that minimizes the sum of squared vertical residuals. A residual is an observed outcome minus its fitted value. The slope gives the fitted change in the outcome for one extra unit of the predictor.

## Inspect the common cause

A confounder can influence both a predictor and an outcome. In this invented example assignment length is fixed before study begins and differs between short and long sets. Inspect within-set comparisons as well as the pooled relationship. The two sets occupy different hint ranges, leaving little evidence about how they would compare at the same number of hints.

```math
\hat b=\frac{\sum_i(x_i-\bar x)(y_i-\bar y)}
{\sum_i(x_i-\bar x)^2}
```

The diagram shows a plausible causal structure. Assignment length affects both measurements. The potential effect of offering another hint remains a research question. A fitted slope alone cannot distinguish that effect from differences in difficulty or prior knowledge.

```dot
"Assignment length" -> "Hints requested" [label="opportunity"]
"Assignment length" -> "Exercises finished" [label="available work"]
"Prior skill" -> "Hints requested" [label="need"]
"Prior skill" -> "Exercises finished" [label="ability"]
```

## Worked example

The three short-set observations pair hints 1, 2 and 3 with completions 3, 2 and 1. The long-set observations pair hints 7, 8 and 9 with completions 9, 8 and 7. Within each set, one additional hint corresponds to one fewer completion. Both fitted slopes are minus one.

Pooling all six observations gives means of five for both columns. The sum of centered cross-products is 50 and the sum of squared hint deviations is 58. The combined slope is 50 divided by 58, about 0.862. The groups are separated enough for the positive between-group pattern to dominate the negative within-group association.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-regression` and add `study.py` from `course/examples/_shared`. Use a fresh Python 3.12 environment. Install `python -m pip install numpy==2.5.4 scipy==1.18.1`. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
pooled slope 0.862 r 0.862
short -1.0
long -1.0
constant predictor
```

## Reading the result

The correlation and slope happen to match because both columns have the same spread. Changing completions to points worth ten each multiplies the slope by ten while preserving correlation. A constant predictor makes the slope denominator zero. Collect observations with variation before fitting a line.

A within-group slope can still reflect struggling learners requesting more help. The six constructed points illustrate a reversal. They provide no empirical reason to force or withhold hints. A stronger follow-up randomizes a hint offer within suitable assignment groups and measures outcomes at a common deadline.

## Interview questions

### Does zero correlation rule out a relationship?

A symmetric curved association can have zero linear correlation. Plot the observations and residuals before choosing a model.

### Why can the pooled slope reverse direction?

Group means move together even as the individual relationships within groups decline. Compare the range and size of each group and ask whether a common cause explains both variables.

### Should every available feature become an adjustment variable?

Choose variables using the causal question and when they were measured. Controlling for a consequence of the hint offer can remove part of its effect or introduce selection bias.

## Revision

Check units, group structure and variation. Compare pooled and within-group trends. Distinguish prediction from the effect of intervening.
