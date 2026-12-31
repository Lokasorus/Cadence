{"id": "gen-loss", "p": "ai", "g": "Generative AI", "title": "Loss functions", "level": "Intermediate", "tags": ["Choose the error a model should minimize", "Mathematics"], "prerequisites": "Residuals, sample means and derivatives", "related": ["gen-statistics", "gen-descent"], "sources": {"PyTorch · Mean squared error": "https://docs.pytorch.org/docs/2.16/generated/torch.nn.MSELoss.html", "Dive into Deep Learning · Linear regression": "https://d2l.ai/chapter_linear-regression/linear-regression.html", "PyTorch · Optimizing model parameters": "https://docs.pytorch.org/tutorials/beginner/basics/optimization_tutorial.html"}, "date": "2027-01-01", "module": "Mathematics"}

## Choose the error a model should minimize

A planner predicts how long a task will take. Most examples are short. One record shows a five-hour task because the user left a timer running. A model trained to minimize squared minutes can spend substantial capacity explaining that unusual observation. Before changing the network, decide what kind of prediction the application needs and whether those long durations are meaningful.

A loss assigns a numerical penalty to a prediction and target. An objective aggregates those penalties and can include regularization. A metric measures behavior for evaluation. They can differ because an optimizer needs a useful update signal while users care about outcomes such as the fraction of tasks scheduled within ten minutes of their real duration.

## Compare squared, absolute and Huber penalties

Write r as prediction minus target. Squared loss grows quadratically and its derivative grows linearly with the residual. Mean squared error for a constant predictor is minimized by the sample mean. Absolute error grows linearly and is minimized by a median. Its derivative away from zero has magnitude one. These two objectives estimate different conditional summaries when the target distribution is asymmetric.

```math
L_{\text{MSE}}=\frac1n\sum_i r_i^2,\qquad
L_{\text{MAE}}=\frac1n\sum_i|r_i|
```

Huber loss is quadratic for small absolute errors and linear beyond a chosen threshold delta. The two pieces meet with matching first derivatives. It limits the influence of very large residuals on an individual prediction gradient while retaining a smooth region around zero. The threshold is in the same units as the residual.

```math
\ell_\delta(r)=
\begin{cases}
r^2/2 & |r|\le\delta\\
\delta(|r|-\delta/2)& |r|>\delta
\end{cases}
```

```dot
"Predicted minutes" -> "Residual"
"Actual minutes" -> "Residual"
"Residual" -> "Squared penalty"
"Residual" -> "Absolute penalty"
"Residual" -> "Huber transition"
```

## Worked example

Use targets 10, 12 and 50 minutes. Their mean is 24 and median is 12. Predicting 24 gives residuals 14, 12 and minus 26. The mean squared error is (196 + 144 + 676) divided by three, or about 338.67. Predicting 12 gives residuals 2, 0 and minus 38, yielding about 482.67. By squared loss the mean wins.

Absolute errors reverse the preference. Predicting 24 gives 52 divided by three, while predicting 12 gives 40 divided by three. For the single residual minus 38, squared loss has derivative minus 76, absolute loss has derivative minus one and Huber with delta five has derivative minus five. A change of loss changes which examples drive training.

The program evaluates the two candidate predictions, validates the formulas against PyTorch and demonstrates the effect of masking a padded target.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `gen-loss.py` and run `python gen-loss.py` with Python 3.11 or newer.

```python
import torch
from torch.nn import functional as F

target = torch.tensor([10., 12., 50.], dtype=torch.float64)
for value in (24., 12.):
    pred = torch.full_like(target, value)
    residual = pred - target
    mse = F.mse_loss(pred, target)
    mae = F.l1_loss(pred, target)
    torch.testing.assert_close(mse, residual.square().mean())
    torch.testing.assert_close(mae, residual.abs().mean())
    print(int(value), round(mse.item(), 2), round(mae.item(), 2))

x = torch.tensor(12., requires_grad=True)
y = torch.tensor(50.)
gradients = []
for criterion in (F.mse_loss, F.l1_loss, lambda a, b: F.huber_loss(a, b, delta=5)):
    x.grad = None
    criterion(x, y).backward()
    gradients.append(x.grad.item())
print("gradients", gradients)
assert gradients == [-76., -1., -5.]

padded = torch.tensor([10., 12., 50., 0.])
mask = torch.tensor([True, True, True, False])
terms = F.mse_loss(torch.full_like(padded, 12.), padded, reduction="none")
assert mask.any()
print("masked MSE", round(terms[mask].mean().item(), 2))
```

```text
24 338.67 17.33
12 482.67 13.33
gradients [-76.0, -1.0, -5.0]
masked MSE 482.67
```

## Reading the result

The final result matches the original three-example calculation because the padded value contributes neither an error nor a denominator entry. Multiplying errors by a zero mask and then averaging over all four positions would dilute the result. Define a policy for an entirely masked batch before taking a mean.

Each loss requires linear work in the number of valid output elements. An unreduced array needs corresponding temporary storage. For sequence tasks decide whether every token or every sequence gets equal influence. Report the training reduction, target units and evaluation distribution. Investigate timer errors with a privacy-preserving data audit rather than automatically removing every long task. Some large deviations may be the cases users most need to predict.

## Interview questions

### Why is mean squared error sensitive to an outlier?

Doubling the error quadruples its contribution to the loss and doubles its prediction gradient. Large residuals can dominate the aggregate update.

### Is the mean always a better duration estimate than the median?

It depends on the penalty and intended decision. Squared error favors the conditional mean. Absolute error favors the conditional median.

### How should a loss be compared across different batch sizes?

Use a consistent reduction and count of valid elements. A summed loss scales with batch size, and averaging per-batch averages can overweight a small final batch.

## Revision

Choose the prediction target and penalty together. Inspect residual gradients, mask invalid positions and evaluate the behavior users actually care about.
