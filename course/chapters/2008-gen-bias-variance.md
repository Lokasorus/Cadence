{"id": "gen-bias-variance", "p": "ai", "g": "Generative AI", "title": "Bias and variance", "level": "Advanced", "tags": ["Explain prediction error across repeated training sets", "ML"], "prerequisites": "Means, variance, regression and sampling", "related": ["gen-fit", "gen-statistics"], "sources": {"scikit-learn · Bias-variance decomposition": "https://scikit-learn.org/stable/auto_examples/ensemble/plot_bias_variance.html", "scikit-learn · Cross-validation": "https://scikit-learn.org/stable/modules/cross_validation.html", "NumPy · Standard deviation": "https://numpy.org/doc/stable/reference/generated/numpy.std.html"}, "date": "2027-01-01", "module": "ML"}

## Explain prediction error across repeated training sets

Two groups train the same model on independently collected practice sessions. Their predictions for one identical learner differ. A third group repeatedly fits a simpler model and gets nearly the same answer every time, yet that answer consistently misses the true duration. We need separate language for systematic error and sensitivity to the training sample.

Fix an input x. Imagine drawing many training sets D from the same process and fitting the same algorithm to each. The prediction at x is now a random variable because D changes. Bias is the gap between the average prediction and the true conditional mean. Variance is the average squared deviation of the fitted predictions from their own mean. The target itself can vary even at a fixed x, producing irreducible noise for the observed features.

## Expand the squared error

Write the future target as a true mean f(x) plus independent zero-mean noise. Add and subtract the average fitted prediction inside the prediction error. Squaring produces the three squared terms and cross terms. The centered prediction has mean zero over training sets. The independent future noise also has mean zero. Their cross terms therefore vanish in expectation.

```math
\begin{aligned}
m(x)&=\mathbb{E}_D[\hat f_D(x)]\\
\mathbb{E}_{D,Y}[(Y-\hat f_D(x))^2]
&=(m(x)-f(x))^2\\
&+\mathbb{E}_D[(\hat f_D(x)-m(x))^2]\\
&+\operatorname{Var}(Y\mid x)
\end{aligned}
```

This familiar additive decomposition concerns squared prediction error under the stated conditions. A classification error percentage cannot be inserted directly into the same formula. Training error is also unsuitable because the fitted model and the training labels are statistically dependent.

```dot
"Many training samples" -> "Predictions at one x"
"Predictions at one x" -> "Average prediction"
"Predictions at one x" -> "Spread around average"
"Average prediction" -> "Squared bias"
"Spread around average" -> "Variance"
"Future observations" -> "Noise"
```

## Worked example

Suppose the true mean duration is ten. Three equally likely training sets yield predictions eight, ten and twelve. Their average is ten, giving zero bias. The prediction variance is (4 + 0 + 4) divided by three, or 2.667. A second estimator always predicts nine. Its squared bias is one and its variance is zero. Let future labels be nine or eleven with equal probability, so their conditional variance is one.

The first estimator's expected squared error is 3.667. The second achieves two despite its systematic underestimate. Averaging independent copies of the first predictor can reduce its variance. The program enumerates the entire finite population of pairs instead of estimating the decomposition from a random run.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Save as `gen-bias-variance.py` and run `python gen-bias-variance.py` with Python 3.11 or newer.

```python
import numpy as np

future = np.array([9., 11.])
predictors = {"variable": np.array([8., 10., 12.]),
              "steady": np.array([9., 9., 9.])}
p = predictors["variable"]
predictors["pair average"] = ((p[:, None] + p[None, :]) / 2).ravel()

def decompose(pred, outcomes):
    center = outcomes.mean()
    bias_sq = (pred.mean() - center)**2
    variance = pred.var(ddof=0)
    noise = outcomes.var(ddof=0)
    direct = ((pred[:, None] - outcomes[None, :])**2).mean()
    np.testing.assert_allclose(direct, bias_sq + variance + noise)
    return [round(float(v), 3) for v in (bias_sq, variance, noise, direct)]

for name, values in predictors.items():
    print(name, decompose(values, future))
np.testing.assert_allclose(predictors["pair average"].var(), p.var()/2)
np.testing.assert_allclose(((p+p)/2).var(), p.var())
```

```text
variable [0.0, 2.667, 1.0, 3.667]
steady [1.0, 0.0, 1.0, 2.0]
pair average [0.0, 1.333, 1.0, 2.333]
```

## Reading the result

Each row prints squared bias, prediction variance, outcome noise and direct expected error. Pairing two independent draws gives nine equally weighted combinations. The variance halves to about 1.333, making total error 2.333. Averaging a predictor with an identical copy leaves its variance unchanged. Correlated ensemble members offer less benefit than independent ones.

The cross-product array requires O(mn) work for m predictions and n future outcomes. The decomposition computes the same expectation in O(m+n) work under independence. Population variance uses a divisor equal to the count because every possible value and its weight are known. Sample estimation is a different setting.

## Apply the idea without pretending to know the truth

On real data the true conditional mean is generally unknown. Retrain under multiple representative splits and seeds to estimate instability. A large consistent gap may suggest inadequate features or model capacity. Strong regularization can increase bias and reduce variance. Ensembles may improve accuracy while multiplying inference cost. Track subgroup errors too. Statistical bias at a fixed input is distinct from fairness concerns about decisions affecting people.

## Interview questions

### Why can a biased model have lower total error?

A reduction in prediction variance can outweigh the increase in squared bias. Compare total expected loss at the deployment inputs.

### Why does more representative training data often help high variance?

Individual unusual observations have less influence on some estimators as sample size grows. Systematic label errors and unrepresentative collection can persist.

### Does averaging many models remove all uncertainty?

Correlated errors remain, shared systematic error can persist and new outcomes can still contain unpredictable variation. Measure ensemble diversity and the cost of additional predictions.

## Revision

Hold the input fixed, vary training sets and evaluate on independent future outcomes. Separate squared bias, estimator variance and irreducible noise before selecting a remedy.
