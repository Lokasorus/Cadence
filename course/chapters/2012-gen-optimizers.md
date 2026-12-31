{"id": "gen-optimizers", "p": "ai", "g": "Generative AI", "title": "Optimizers", "level": "Advanced", "tags": ["Compare SGD, momentum and Adam on the same gradient stream", "ML"], "prerequisites": "Gradient descent, moving averages and training steps", "related": ["gen-descent", "gen-backprop", "gen-fit"], "sources": {"PyTorch · Optimizers": "https://docs.pytorch.org/docs/2.16/optim.html", "PyTorch · Optimizing model parameters": "https://docs.pytorch.org/tutorials/beginner/basics/optimization_tutorial.html", "Dive into Deep Learning · Gradient descent": "https://d2l.ai/chapter_optimization/gd.html"}, "date": "2027-01-01", "module": "ML"}

## Compare SGD, momentum and Adam on the same gradient stream

A training run sees a large gradient along one coordinate and a much smaller but consistent gradient along another. A single learning rate moves the first coordinate rapidly while the second barely changes. Later a noisy batch reverses the first gradient. Should the optimizer follow the reversal immediately, smooth it or scale each coordinate using its past behavior?

An optimizer turns supplied gradients into parameter updates. The loss and graph determine the gradients. The optimizer determines how history, scaling, regularization and the learning-rate schedule affect the step. A common comparison error is to change several of these at once and attribute every improvement to one algorithm.

## Read the state each method retains

Plain stochastic gradient descent subtracts the current gradient multiplied by the learning rate. In the momentum convention used below, a velocity buffer accumulates gradients with a decay factor. Repeated gradients pointing the same way build a larger velocity. A sudden reversal has to overcome that stored direction. Other conventions multiply the new gradient by one minus the decay, so inspect the exact definition when reproducing results.

```math
v_t=\mu v_{t-1}+g_t,\qquad
w_t=w_{t-1}-\eta v_t
```

Adam maintains an exponential average of gradients and an exponential average of squared gradients for each parameter. Initializing at zero biases early estimates toward zero. Bias correction divides by one minus the relevant decay raised to the step count. The denominator uses a square root plus a small stabilizing value.

```math
m_t=\beta_1m_{t-1}+(1-\beta_1)g_t
```

```math
v_t=\beta_2v_{t-1}+(1-\beta_2)g_t^2
```

```math
w_t=w_{t-1}-\eta\frac{m_t/(1-\beta_1^t)}{\sqrt{v_t/(1-\beta_2^t)}+\epsilon}
```

The products, squares and divisions in Adam are coordinatewise. The second moment is an average of squared gradients, not the variance around their mean. Its scaling can make the first updates similar in magnitude even when raw gradients differ substantially.

```dot
"Current gradient" -> "SGD step"
"Current gradient" -> "Momentum buffer"
"Current gradient" -> "Adam first moment"
"Current gradient" -> "Adam second moment"
"Adam first moment" -> "Correct and normalize"
"Adam second moment" -> "Correct and normalize"
"Correct and normalize" -> "Parameter step"
```

## Worked example

Start both coordinates at one and use learning rate 0.1. The first supplied gradient is (2,0.2). Plain SGD reaches (0.8,0.98). Momentum with a fresh buffer takes the same first step. Adam's corrected first moments are (2,0.2), and its corrected second moments are (4,0.04). Dividing by the square roots gives nearly (1,1), so the updated parameters are about (0.9,0.9).

Repeat the same gradient, then reverse only its first component. With momentum 0.9 the first-coordinate velocity progresses through 2, 3.8 and 1.42. The final raw gradient is negative, yet the accumulated velocity remains positive. The example supplies identical gradients deliberately to isolate update rules. In actual training each optimizer changes the next gradient by changing the model.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `gen-optimizers.py` and run `python gen-optimizers.py` with Python 3.11 or newer.

```python
import torch

stream = [[2., 0.2], [2., 0.2], [-2., 0.2]]

def run(method):
    w = torch.nn.Parameter(torch.ones(2, dtype=torch.float64))
    if method == "adam":
        opt = torch.optim.Adam([w], lr=0.1, betas=(0.9, 0.999), eps=1e-8)
    else:
        opt = torch.optim.SGD([w], lr=0.1, momentum=0.9 if method == "momentum" else 0)
    path = []
    for pair in stream:
        opt.zero_grad(set_to_none=True)
        w.grad = torch.tensor(pair, dtype=w.dtype)
        opt.step()
        path.append(w.detach().clone())
    return torch.stack(path)

paths = {name: run(name) for name in ("sgd", "momentum", "adam")}
for name, steps in paths.items():
    print(name, [[round(v, 4) for v in row] for row in steps.tolist()])
torch.testing.assert_close(paths["sgd"][0], paths["momentum"][0])
torch.testing.assert_close(paths["adam"][0], torch.tensor([0.9, 0.9], dtype=torch.float64))
assert paths["momentum"][2, 0] < paths["momentum"][1, 0]
assert paths["sgd"][2, 0] > paths["sgd"][1, 0]
```

```text
sgd [[0.8, 0.98], [0.6, 0.96], [0.8, 0.94]]
momentum [[0.8, 0.98], [0.42, 0.942], [0.278, 0.8878]]
adam [[0.9, 0.9], [0.8, 0.8], [0.7738, 0.7]]
```

## Reading the result

SGD immediately responds to the reversal. Momentum continues in its accumulated direction. Adam smooths the first moment and scales by past squared gradients. These trajectories show mechanics only. They cannot establish which optimizer will generalize better. Compare tuned learning rates on the same data split, initialization policy and training budget.

For P dense parameters each method performs O(P) update work. Momentum adds one buffer and standard Adam adds two moment buffers. For 100 million float32 parameters those two arrays require about 800 MB before weights, gradients and activations. Checkpoint optimizer state, schedule, step number and necessary randomness for a faithful restart. Saving only weights restarts the history.

AdamW applies decoupled weight decay. Adding a penalty gradient to the loss can interact differently with adaptive scaling. Record optimizer conventions, validation metrics, memory and time per useful token when comparing experiments.

## Interview questions

### Why correct Adam's moments early in training?

A moving average initialized at zero underestimates a constant nonzero signal at first. Dividing by the accumulated effective weights removes that initialization effect.

### Can momentum move against the current descent direction?

Yes. The stored velocity can dominate a single reversed gradient. This smooths noise but can also overshoot a sharp change.

### Why might a resumed run diverge from an uninterrupted one?

Missing moments, changed learning-rate schedule, data order or random state all alter subsequent updates. Test by comparing the next few losses and parameters from the same saved boundary.

## Revision

Separate gradient computation from optimizer state. Work through the first step, inspect behavior after a reversal and budget checkpoint memory before selecting an optimizer.
