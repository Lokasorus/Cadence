{"id": "gen-calculus", "p": "ai", "g": "Generative AI", "title": "Calculus", "level": "Beginner", "tags": ["Measure how a small parameter change affects prediction error", "Mathematics"], "prerequisites": "Functions, squares and coordinate graphs", "related": ["gen-linear", "gen-statistics"], "sources": {"Dive into Deep Learning · Calculus": "https://d2l.ai/chapter_preliminaries/calculus.html", "Dive into Deep Learning · Gradient descent": "https://d2l.ai/chapter_optimization/gd.html"}, "date": "2027-01-01", "module": "Mathematics"}

## Measure how a small parameter change affects prediction error

A toy model predicts how many minutes a learner needs for a task. It multiplies a difficulty score of two by a weight w. The actual time is six minutes. At w = 2 the prediction is four. We could try many nearby weights and compare their errors. Calculus gives a more direct signal by measuring the local slope of the error as a function of the weight.

A function assigns an output to each input. A derivative describes the instantaneous rate of change of that output with respect to an input. For a nonzero step h, the difference quotient measures the average change over a finite interval. Taking its limit as h approaches zero gives the derivative when the limit exists.

```math
f'(w)=\lim_{h\to0}\frac{f(w+h)-f(w)}{h}
```

The derivative is itself a function of the current position. A positive derivative means a sufficiently small increase in the weight raises the objective locally. A negative derivative means increasing it lowers the objective locally. A zero derivative needs more context because a flat point can be a minimum, maximum or stationary inflection.

## Differentiate the prediction and loss together

Let the model output be p = 2w. Define a residual r = p minus 6. The loss is one half of the squared residual. The factor one half simplifies the derivative and does not change the minimizing weight. The derivative of the loss with respect to the residual is r. The residual changes one-for-one with the prediction and the prediction changes twice as quickly as the weight.

```math
L(w)=\tfrac12(2w-6)^2,\qquad
\frac{dL}{dw}=\frac{dL}{dr}\frac{dr}{dp}\frac{dp}{dw}=r\cdot1\cdot2
```

This product is the chain rule. Each factor measures local sensitivity along one edge of a computation. A deeper model applies this same idea through many operations and adds contributions at branches.

```dot
"Weight 2" -> "Prediction 4" [label="times 2"]
"Prediction 4" -> "Residual -2" [label="minus 6"]
"Residual -2" -> "Loss 2" [label="square and halve"]
"Loss 2" -> "Slope at weight -4"
```

## Worked example

At w = 2 the loss is 2 and the derivative is minus 4. A small step of 0.1 predicts a loss change of approximately minus 0.4. The actual new prediction is 4.2, residual minus 1.8 and loss 1.62. The linear approximation gives 1.6. The missing 0.02 comes from curvature.

Expanding the square makes the limit visible. The exact change contains a term proportional to h and another proportional to the square of h. Divide by h and the second term vanishes as h approaches zero.

```math
L(w+h)-L(w)=2(2w-6)h+2h^2
```

The program checks the analytic derivative using centered differences, compares the local approximation with the actual value and examines an absolute-value loss at a corner. It uses plain Python so each operation can be traced directly.

## Implementation

Save as `gen-calculus.py` and run `python gen-calculus.py` with Python 3.11 or newer.

```python
from math import isclose

def loss(w):
    return 0.5 * (2*w - 6)**2

def derivative(w):
    return 2 * (2*w - 6)

def centered(f, x, h):
    if h <= 0:
        raise ValueError("positive step required")
    return (f(x+h) - f(x-h)) / (2*h)

for w in (2., 3., 4.):
    numeric = centered(loss, w, 1e-5)
    assert isclose(numeric, derivative(w), rel_tol=1e-8, abs_tol=1e-8)
    print("weight", w, "loss", loss(w), "slope", derivative(w))

step = 0.1
predicted = loss(2) + derivative(2) * step
actual = loss(2 + step)
print("linear and actual", round(predicted, 3), round(actual, 3))
assert isclose(actual - predicted, 2*step**2)
h = 1e-4
left = (abs(0) - abs(-h)) / h
right = (abs(h) - abs(0)) / h
print("one-sided slopes", left, right)
assert left != right and centered(abs, 0, h) == 0
```

```text
weight 2.0 loss 2.0 slope -4.0
weight 3.0 loss 0.0 slope 0.0
weight 4.0 loss 2.0 slope 4.0
linear and actual 1.6 1.62
one-sided slopes -1.0 1.0
```

## Reading the result

At w = 3 the slope is zero and the loss reaches its lowest possible value. The second derivative is four everywhere, so this quadratic bends upward. At w = 4 the loss has returned to two but the slope is positive. Identical loss values can therefore suggest opposite update directions.

The centered estimate at the corner of absolute value is zero even though the one-sided derivatives disagree. A numerical estimate alone can conceal nondifferentiability. Automatic differentiation libraries use documented conventions at such points. When verifying smooth formulas, avoid steps so tiny that subtraction loses significant digits and test several scales.

Each centered estimate needs two function evaluations. Checking every coordinate of a million-weight model this way would be costly. Use a few coordinates or directions for verification and reverse-mode differentiation for training. Evaluate improved performance on held-out data because reducing one training example's loss may harm another.

## Interview questions

### Why does the factor two appear twice before simplification?

Differentiating the square supplies one factor that cancels the one half. Differentiating the inner prediction contributes the remaining factor two.

### Is a negative slope permission to take an arbitrarily large positive step?

The slope describes a neighborhood. A sufficiently large move crosses the minimum and may produce a larger error than the starting value.

### Why might a correct implementation fail a finite-difference check?

Poor step size, floating-point cancellation, stochastic operations or a nondifferentiable point can all distort the estimate. Freeze randomness and compare at smooth points with several step sizes.

## Revision

Measure local change with a derivative, multiply sensitivities through a chain and check small numerical perturbations. A slope guides a local decision.
