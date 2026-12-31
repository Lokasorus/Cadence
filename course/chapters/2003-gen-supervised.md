{"id": "gen-supervised", "p": "ai", "g": "Generative AI", "title": "Supervised learning", "level": "Intermediate", "tags": ["Predict a duration using labels available only after the task", "ML"], "prerequisites": "Linear regression, loss functions and training splits", "related": ["gen-loss", "gen-ml", "gen-descent"], "sources": {"scikit-learn · Supervised learning": "https://scikit-learn.org/stable/supervised_learning.html", "scikit-learn · Common pitfalls": "https://scikit-learn.org/stable/common_pitfalls.html", "scikit-learn · Cross-validation": "https://scikit-learn.org/stable/modules/cross_validation.html", "Dive into Deep Learning · Linear regression": "https://d2l.ai/chapter_linear-regression/linear-regression.html"}, "date": "2027-01-01", "module": "ML"}

## Predict a duration using labels available only after the task

A planner wants to estimate how many minutes a learner will need for a practice set. Before the session, it knows the number of questions. After the session, the timer records the actual duration. Each completed set gives an input-output pair. Supervised learning estimates a mapping from observed features to known targets so it can make predictions when the target is still unknown.

A real-valued target makes this regression. Predicting whether the session will finish before a deadline is classification. Even when both tasks use the same features, they need different output representations, losses and success criteria. Decide which decision the application needs before choosing an algorithm.

## Control what evidence enters each split

Training examples determine fitted parameters. A validation set guides choices such as feature selection or polynomial degree. A test set estimates the final procedure's performance on previously unused data. Repeatedly revising the model to improve test scores turns that test set into another validation set. Preserve a final comparison until the procedure is fixed.

If a learner's sessions are strongly related, randomly separating individual rows can put nearly identical observations in training and evaluation. Use a group split for new learners. For forecasting future sessions of known learners, use an appropriate time split. Fit preprocessing, including normalization and missing-value imputation, using only the training portion of each split.

Consider a linear predictor with intercept b and slope w. With one feature, least squares minimizes the sum of squared gaps between measured and predicted duration. The slope equals the centered input-target product sum divided by the centered input square sum when the input varies.

```math
w=\frac{\sum_i(x_i-\bar x)(y_i-\bar y)}{\sum_i(x_i-\bar x)^2},
\qquad b=\bar y-w\bar x
```

```dot
"Training pairs" -> "Fit slope and intercept"
"Validation sessions" -> "Compare to baseline"
"Fit slope and intercept" -> "Compare to baseline"
"Compare to baseline" -> "Freeze procedure"
"Separate test" -> "Final evaluation"
"Freeze procedure" -> "Final evaluation"
```

## Worked example

Four training sessions have 1, 2, 3 and 4 questions and durations 5, 8, 11 and 14 minutes. Their means are 2.5 and 9.5. The centered product sum is 15 and the centered input square sum is five. The fitted slope is three minutes per question and the intercept is two. The model predicts 17 minutes for five questions.

Use a constant baseline of 9.5 minutes, fitted on the same training rows. Compare candidates by validation mean absolute error. The example deliberately fits with squared loss and evaluates in absolute minutes, a unit an interface can explain. The final rows introduce small deviations from the training relationship.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Save as `gen-supervised.py` and run `python gen-supervised.py` with Python 3.11 or newer.

```python
import numpy as np

x = np.array([1., 2., 3., 4.])
y = np.array([5., 8., 11., 14.])
valid = np.array([[5., 18.], [6., 19.]])
test = np.array([[7., 24.], [8., 25.]])

def design(values):
    return np.column_stack([np.ones(len(values)), values])

coeff, _, rank, _ = np.linalg.lstsq(design(x), y, rcond=None)
assert rank == 2 and coeff.shape == (2,)
np.testing.assert_allclose(coeff, [2., 3.])
baseline = np.array([y.mean(), 0.])

def mae(rows, weights):
    predictions = design(rows[:, 0]) @ weights
    assert predictions.shape == rows[:, 1].shape
    return float(np.abs(predictions - rows[:, 1]).mean())

candidates = {"constant": baseline, "line": coeff}
for name, weights in candidates.items():
    print(name, "validation MAE", round(mae(valid, weights), 3))
winner = min(candidates, key=lambda name: mae(valid, candidates[name]))
print("selected", winner)
print("test MAE", round(mae(test, candidates[winner]), 3))
assert winner == "line"
```

```text
constant validation MAE 9.0
line validation MAE 1.0
selected line
test MAE 1.0
```

## Reading the result

The constant predictor misses by nine minutes on average in validation. The line misses by one minute. On the test set it predicts 23 and 26 against 24 and 25. The test error is also one minute. This tiny sequence is intentionally easy. Larger assignments may involve extra setup or fatigue. A fitted line extrapolates indefinitely even when that assumption fails.

The explicit design matrix has shape (4,2) because the first column fits the intercept. A dense least-squares solve for n rows and d features typically costs O(nd²) when n is much larger than d. For one varying feature the closed form needs one linear pass over centered data. Use stable library solvers when features are nearly dependent.

Monitor errors by assignment size and learner group, remove accidental timer leakage and handle missing labels transparently. A model trained only on completed sessions may underestimate the longest abandoned tasks. Avoid retaining individual study histories when aggregate or local fitting is sufficient.

## Interview questions

### Why would the recorded end time be a bad input?

The planner must predict before the session starts. A feature known only after completion leaks target information and cannot support the real decision.

### What if all training sessions have the same question count?

The centered denominator is zero. The observations cannot identify separate slope and intercept effects. Gather more varied inputs or fit a simpler constant.

### How would you compare two feature pipelines without using the final test repeatedly?

Select pipelines through validation or group-aware cross-validation within the development data. Freeze the winner and evaluate the preserved test set once.

## Revision

Specify the prediction moment, label and split unit. Fit transformations only on training data, compare with a baseline and report final error in useful units.
