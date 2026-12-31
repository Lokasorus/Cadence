{"id": "gen-backprop", "p": "ai", "g": "Generative AI", "title": "Backpropagation", "level": "Advanced", "tags": ["Accumulate gradients when a weight affects the loss twice", "ML"], "prerequisites": "Partial derivatives, gradients and neural network layers", "related": ["gen-gradients", "gen-network", "gen-activations"], "sources": {"Dive into Deep Learning · Backpropagation": "https://d2l.ai/chapter_multilayer-perceptrons/backprop.html", "PyTorch · Automatic differentiation": "https://docs.pytorch.org/tutorials/beginner/basics/autogradqs_tutorial.html", "PyTorch · Autograd mechanics": "https://docs.pytorch.org/docs/2.16/notes/autograd.html"}, "date": "2027-01-01", "module": "ML"}

## Accumulate gradients when a weight affects the loss twice

A language model can reuse one embedding table both when reading tokens and when scoring possible outputs. Updating that shared table requires accounting for every way its values influenced the loss. A common mistake in a handwritten backward pass is to compute one contribution correctly and then replace it with another.

Backpropagation is reverse-mode differentiation applied to a network's computation graph. The forward pass records the values needed by later derivative rules. The reverse pass starts from the scalar loss with sensitivity one. At each operation multiply the incoming sensitivity by the local derivative and accumulate the result for each input. When one value feeds two branches, add the contributions from both branches before propagating farther.

## Draw the shared node before differentiating

Take one input x and one shared scalar weight w. A hidden activation h equals wx. A prediction p uses the same weight again and adds a direct connection from h. Thus p equals wh plus h. The loss is half the squared difference between p and a target y. There is a short path from w to the second multiplication and a longer path through h.

```math
h=wx,\qquad p=wh+h,\qquad L=\tfrac12(p-y)^2
```

Let g be the derivative of L with respect to p. The direct contribution to the gradient of w is g times h. The derivative with respect to h receives a contribution gw from multiplication and g from addition. Multiply their sum by x to get the indirect contribution to w.

```math
\frac{dL}{dw}=(p-y)h+(p-y)(w+1)x
```

This sum is required by the chain rule within one graph. Accumulating gradients across separate training batches is an additional behavior controlled by the training loop.

```dot
"Shared w" -> "h equals wx"
"Input x" -> "h equals wx"
"Shared w" -> "Multiply w by h"
"h equals wx" -> "Multiply w by h"
"h equals wx" -> "Add h"
"Multiply w by h" -> "Add h"
"Add h" -> "Squared loss"
```

## Worked example

Set x = 2, w = 3 and y = 20. The hidden activation is six and the prediction is 24. The loss is eight. The prediction sensitivity is four. The direct contribution to w is 4 times 6 = 24. The hidden sensitivity is 4 times 3 plus 4 = 16. Passing that through h contributes 16 times 2 = 32. The full derivative is 56.

An independent check substitutes the forward equations to obtain p = x times the sum of w squared and w. Differentiating this expression gives x times (2w + 1), which is fourteen. Multiplying by the residual gives the same 56. The program compares reverse accumulation, a centered perturbation and a deliberately disconnected branch.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `gen-backprop.py` and run `python gen-backprop.py` with Python 3.11 or newer.

```python
import torch

x = torch.tensor(2., dtype=torch.float64)
w = torch.tensor(3., dtype=torch.float64, requires_grad=True)
y = 20.

def loss(weight):
    h = weight * x
    return 0.5 * (weight*h + h - y)**2

hidden = w * x
hidden.retain_grad()
prediction = w * hidden + hidden
objective = 0.5 * (prediction - y)**2
objective.backward()
print("loss", objective.item(), "hidden gradient", hidden.grad.item())
print("shared gradient", w.grad.item())
assert hidden.grad.item() == 16 and w.grad.item() == 56

with torch.no_grad():
    step = 1e-5
    numeric = (loss(w + step) - loss(w - step)) / (2*step)
    torch.testing.assert_close(numeric, w.grad)

w.grad = None
fixed = (w*x).detach()
partial = 0.5 * (w*fixed + fixed - y)**2
partial.backward()
assert partial.item() == objective.item()
print("disconnected gradient", w.grad.item())
assert w.grad.item() == 24
```

```text
loss 8.0 hidden gradient 16.0
shared gradient 56.0
disconnected gradient 24.0
```

## Reading the result

The incomplete graph produces the same forward value but only the direct derivative of 24. Detaching the hidden activation treats it as a constant during differentiation. This is appropriate when intentionally freezing a path. In accidental use it can leave a model that predicts normally while learning the wrong update. The intermediate activation needs retain_grad for inspection because it is not a leaf tensor.

## Scale the reverse pass

For a scalar objective, reverse mode typically costs a small multiple of the forward computation while obtaining gradients for all participating parameters. Storing every intermediate can dominate memory on long sequences. Activation checkpointing discards selected intermediate values and recomputes them during backward, trading more work for lower peak memory. Preserve random behavior appropriately during recomputation.

Use small deterministic double-precision checks before relying on large training runs. Check finite gradients, disconnected parameters and the effect of reduction choices. Avoid exporting raw intermediate activations from private training examples. A model can have correct predictions at initialization and still contain an incorrect training graph.

## Interview questions

### Why sum gradient contributions at a shared input?

The same perturbation changes every downstream use simultaneously. The total first-order change is the sum of contributions along those paths.

### Why can the detached version pass a forward test?

Detaching preserves the numerical value and removes its derivative history. Only a backward or perturbation check reveals the missing dependency.

### Why is recomputing activations useful for long sequences?

The backward pass needs selected forward values. Recreating them from stored boundaries can fit a larger sequence in memory at the cost of additional computation.

## Revision

Trace every dependence, multiply along a path and add at branches. Verify the complete gradient independently and distinguish intentional freezing from accidental disconnection.
