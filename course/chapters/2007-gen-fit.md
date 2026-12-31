{"id": "gen-fit", "p": "ai", "g": "Generative AI", "title": "Overfitting and underfitting", "level": "Intermediate", "tags": ["Tell a model that memorizes noise from one that misses the pattern", "ML"], "prerequisites": "Regression, held-out samples and squared loss", "related": ["gen-supervised", "gen-loss", "gen-statistics"], "sources": {"scikit-learn · Cross-validation": "https://scikit-learn.org/stable/modules/cross_validation.html", "scikit-learn · Common pitfalls": "https://scikit-learn.org/stable/common_pitfalls.html", "Dive into Deep Learning · Linear regression": "https://d2l.ai/chapter_linear-regression/linear-regression.html"}, "date": "2027-01-01", "module": "ML"}

## Tell a model that memorizes noise from one that misses the pattern

A student fits a curve to practice results from a short revision period. A straight line misses the way improvement accelerates. A complicated curve passes through every observed point, including a day when the timer was left running. Which curve should be used to predict new sessions? Training error answers how well the curve explains data it already saw. Generalization concerns future observations from the intended population.

Underfitting occurs when the learned relationship is too limited or training is insufficient to capture useful patterns. Overfitting occurs when choices tuned to the available sample perform poorly on new data. A large gap between training and validation error can be a symptom of overfitting, but distribution shift, duplicate contamination and inconsistent preprocessing can create misleading gaps too.

## Use learning curves to distinguish causes

Compare training and validation error across model capacity, number of training examples or training steps. If both errors remain high, verify labels and the optimization procedure before increasing capacity. If training error falls while validation error rises, save the best validation checkpoint and investigate whether the model is fitting noise. Additional representative data, regularization, feature changes and early stopping address different causes.

A degree-d polynomial uses columns for powers zero through d. Increasing d expands the available functions. At nine distinct training inputs a degree-eight polynomial can interpolate every target. The behavior between observations still depends on the noise. To isolate that issue the example creates a known quadratic signal on the interval from minus one to one and adds deliberately irregular measurement errors to the training set.

```math
\hat y(x)=\sum_{j=0}^{d}w_j x^j,\qquad
\operatorname{MSE}=\frac1n\sum_i(\hat y(x_i)-y_i)^2
```

```dot
"Same noisy observations" -> "Constant predictor"
"Same noisy observations" -> "Quadratic"
"Same noisy observations" -> "Degree eight"
"Constant predictor" -> "Compare held-out error"
"Quadratic" -> "Compare held-out error"
"Degree eight" -> "Compare held-out error"
```

## Worked example

The true function is one plus twice the square of x. It equals one at zero and three at either endpoint. A constant prediction cannot reproduce that shape. The degree-two model has exactly the required terms but must estimate them from data. The degree-eight model has nine coefficients for nine observations. It can reproduce the measured value at every training point even when a measurement is wrong.

The validation grid uses intermediate points. A separate shifted test grid remains unused until degree selection finishes. Both use clean targets because the artificial experiment is measuring recovery of the underlying relationship. A real benchmark may instead have noisy evaluation labels and an irreducible error floor.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Save as `gen-fit.py` and run `python gen-fit.py` with Python 3.11 or newer.

```python
import numpy as np

def signal(x):
    return 1 + 2*x*x

def design(x, degree):
    return np.vander(x, degree + 1, increasing=True)

def mse(true, predicted):
    assert true.shape == predicted.shape
    return float(np.mean((true - predicted)**2))

x = np.linspace(-1, 1, 9)
noise = np.array([0., 0.12, -0.15, 0.08, -0.13, 0.09, -0.08, 0.15, 0.])
y = signal(x) + noise
valid = (x[1:] + x[:-1]) / 2
test = x[:-1] + 0.07
models, errors = {}, {}
for degree in (0, 2, 8):
    matrix = design(x, degree)
    weights = np.linalg.lstsq(matrix, y, rcond=None)[0]
    models[degree] = weights
    train_error = mse(y, matrix @ weights)
    valid_error = mse(signal(valid), design(valid, degree) @ weights)
    errors[degree] = valid_error
    print(degree, round(train_error, 5), round(valid_error, 5))
    if degree == 8:
        assert train_error < 1e-15
best = min(errors, key=errors.get)
assert best == 2
print("test", best, round(mse(signal(test), design(test, best) @ models[best]), 5))
```

```text
0 0.5773 0.36271
2 0.01014 0.00039
8 0.0 0.29218
test 2 0.00033
```

## Reading the result

The most flexible candidate interpolates the training sample yet loses on validation. The constant model makes large errors even on training data. The middle candidate wins because the signal is quadratic by construction. This experiment demonstrates a possible behavior. High-dimensional neural models can sometimes generalize despite interpolation, so parameter count alone is an incomplete diagnosis.

Building the design matrix uses O(nd) memory. A dense solve with many more rows than columns usually takes O(nd²) work. Very high powers can introduce numerical instability, especially outside a normalized interval. Separate those numerical issues from statistical generalization by checking the condition of the matrix and repeating the fit with stable bases.

For production, split at the appropriate user or time boundary, inspect rare cases and avoid revisiting the final test during tuning. Reduce collection of personal records by choosing informative examples and tracking whether errors persist after more data.

## Interview questions

### Does perfect training accuracy prove overfitting?

No. Check independent examples and whether the task is intrinsically easy. Memorization becomes a problem when it reduces performance on the intended population.

### Why can increasing training time worsen validation performance?

Later updates can specialize to sample-specific errors after learning broad patterns. Compare checkpoints on a consistent validation set and preserve the best one.

### How can you distinguish overfitting from distribution shift?

Compare training-like holdouts with later or differently sourced data, audit preprocessing and inspect error slices. A model that performs well in distribution but fails in a new setting needs a different investigation.

## Revision

Compare training and validation behavior, diagnose data and optimization issues and choose capacity without using the final test as a tuning signal.
