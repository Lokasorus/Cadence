{"id": "gen-gradients", "p": "ai", "g": "Generative AI", "title": "Gradients", "level": "Intermediate", "tags": ["Find the direction that changes a multi-parameter loss fastest", "Mathematics"], "prerequisites": "Partial derivatives, dot products and matrix shapes", "related": ["gen-calculus", "gen-dot", "gen-matrices"], "sources": {"PyTorch · Automatic differentiation": "https://docs.pytorch.org/tutorials/beginner/basics/autogradqs_tutorial.html", "Dive into Deep Learning · Calculus": "https://d2l.ai/chapter_preliminaries/calculus.html", "Dive into Deep Learning · Backpropagation": "https://d2l.ai/chapter_multilayer-perceptrons/backprop.html"}, "date": "2027-01-01", "module": "Mathematics"}

## Find the direction that changes a multi-parameter loss fastest

A model predicts a score from two features, time spent and practice attempts. Adjusting either weight changes the same prediction. A derivative with respect to the first weight holds the second fixed. A derivative with respect to the second holds the first fixed. The gradient collects those partial derivatives into one vector with the same coordinates as the weights.

For a differentiable scalar objective, a small displacement changes the loss approximately by the dot product of the gradient and the displacement. The direction with the largest first-order increase among unit-length moves is the normalized gradient when the gradient is nonzero. Reversing that direction gives the steepest first-order decrease under the Euclidean norm.

```math
L(w+\Delta w)\approx L(w)+\nabla L(w)^\top\Delta w
```

This statement depends on how distance is measured in parameter space. Changing feature units changes gradient magnitudes. A weight attached to measurements in milliseconds can receive much larger gradients than one attached to a binary indicator. Inspect feature scales and typical update sizes before interpreting large gradients as greater feature importance.

## Derive an entire batch with one matrix expression

Take a design matrix X with n rows and d columns, weights w of length d and target vector y of length n. The residual vector r equals Xw minus y. The objective is half the mean squared error. Each row contributes its residual multiplied by that row's feature values. Summing those contributions by column and dividing by n produces the gradient.

```math
L=\frac{1}{2n}\sum_{i=1}^n r_i^2,\qquad
\frac{\partial L}{\partial w_j}=\frac1n\sum_i r_iX_{ij},
\qquad\nabla_wL=\frac{X^\top r}{n}
```

```dot
"Inputs X and weights w" -> "Predictions Xw"
"Predictions Xw" -> "Residual vector"
"Targets y" -> "Residual vector"
"Residual vector" -> "Transpose X times residual"
"Transpose X times residual" -> "Divide by batch size"
```

## Worked example

Use rows (1,2) and (3,1), weights (1,1) and targets (5,3). Predictions are (3,4) and residuals are (-2,1). The loss is five divided by four. The first example contributes (-2,-4) and the second contributes (3,1). Their mean is (0.5,-1.5). Increasing both weights equally by a tiny amount changes the loss at rate minus one along displacement (1,1). That displacement is not a unit vector.

For a unit direction (0.6,0.8), the directional derivative is 0.5 times 0.6 minus 1.5 times 0.8, or minus 0.9. The program compares the formula, PyTorch autograd and a numerical directional derivative. It uses double precision to keep the numerical check informative.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `gen-gradients.py` and run `python gen-gradients.py` with Python 3.11 or newer.

```python
import torch

torch.set_default_dtype(torch.float64)
X = torch.tensor([[1., 2.], [3., 1.]])
y = torch.tensor([5., 3.])
w = torch.tensor([1., 1.], requires_grad=True)

def objective(weights):
    predictions = X @ weights
    assert predictions.shape == y.shape
    return 0.5 * (predictions - y).square().mean()

value = objective(w)
value.backward()
with torch.no_grad():
    formula = X.T @ (X @ w - y) / len(y)
    torch.testing.assert_close(w.grad, formula)
    direction = torch.tensor([0.6, 0.8])
    h = 1e-5
    numeric = (objective(w+h*direction) - objective(w-h*direction)) / (2*h)
    expected = formula @ direction
    torch.testing.assert_close(numeric, expected)
    assert objective(w - 0.05*formula) < value
    print("loss", value.item())
    print("gradient", w.grad.tolist())
    print("directional", round(numeric.item(), 5))
w.grad = None
objective(w).backward()
torch.testing.assert_close(w.grad, formula)
```

```text
loss 1.25
gradient [0.5, -1.5]
directional -0.9
```

## Reading the result

The reported gradient has two elements because there are two parameters. Its components have opposite signs even though both starting weights are positive. The direction check verifies a combination of both coordinates using only two extra evaluations. A single projection can miss an error perpendicular to that direction, so comprehensive checks use several independent directions.

Autograd accumulates gradients on leaf tensors across backward calls. Setting the gradient to None before repeating the computation avoids double counting. A prediction shaped (n,1) and a target shaped (n,) can broadcast to (n,n), introducing unintended comparisons. The explicit shape assertion prevents that particular mistake.

The matrix expression requires O(nd) work. Reverse-mode differentiation computes many partial derivatives of a scalar together but retains intermediate activations. Monitor gradient norms, numerical finiteness and validation quality. A small training gradient can reflect a minimum, a saddle point or an insensitive model.

## Interview questions

### Why does the transpose appear in the formula?

Each parameter collects contributions from all examples. Transposing changes the n-by-d input into d-by-n so the example dimension is summed against the residual vector.

### What does a zero directional derivative tell us?

Loss has no first-order change along that direction at the current point. Other directions may still have nonzero derivatives, and second-order changes can remain.

### How can a larger batch alter gradient scale?

Averaging keeps the expected scale comparable under similar sampling, while summing usually increases magnitude with batch size. Check the reduction convention before changing the learning rate.

## Revision

A gradient combines partial derivatives. Check its shape, derive the batch reduction and compare an independent directional derivative before trusting an optimizer.
