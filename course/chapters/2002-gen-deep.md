{"id": "gen-deep", "p": "ai", "g": "Generative AI", "title": "Deep learning", "level": "Intermediate", "tags": ["See what an extra nonlinear layer can represent", "ML"], "prerequisites": "Affine maps, gradients and basic tensor shapes", "related": ["gen-linear", "gen-matrices", "gen-gradients"], "sources": {"Dive into Deep Learning · Multilayer perceptrons": "https://d2l.ai/chapter_multilayer-perceptrons/mlp.html", "Dive into Deep Learning · Backpropagation": "https://d2l.ai/chapter_multilayer-perceptrons/backprop.html", "PyTorch · Optimizing model parameters": "https://docs.pytorch.org/tutorials/beginner/basics/optimization_tutorial.html"}, "date": "2027-01-01", "module": "ML"}

## See what an extra nonlinear layer can represent

A recommendation depends on how far the current schedule differs from the student's usual routine. Both an unusually early session and an unusually late one deserve a warning. A single linear score increases in one direction and decreases in the other. No one-sided threshold on that score can flag both extremes while accepting the middle.

Deep learning uses several learned transformations to build intermediate representations. A hidden feature is computed inside the model instead of being supplied directly as an input label. Early layers can encode local patterns and later layers combine them. Depth alone cannot guarantee meaningful features. The operations, objective, data and training procedure determine what representations become useful.

## Understand why nonlinearity matters

Two consecutive affine layers with no intervening nonlinear operation can be collapsed. Substitute the first layer into the second. The product of the two weight matrices gives a new weight matrix, and the transformed first bias plus the second gives a new bias.

```math
A_2(A_1x+b_1)+b_2=(A_2A_1)x+(A_2b_1+b_2)
```

A rectified linear unit, ReLU, outputs its input above zero and zero otherwise. A pair of ReLUs can separate positive and negative deviations. Adding their outputs gives absolute distance. A later layer can combine several distances or apply a threshold. This turns one global line into a function with regions that behave differently.

```math
h_1=\max(x,0),\qquad h_2=\max(-x,0),\qquad h_1+h_2=|x|
```

The example uses chosen weights to prove a representational possibility. Training a model is a separate task of finding useful weights from examples. A handcrafted absolute-value feature solves this small case even more simply. In images or text, relevant intermediate combinations are much harder to enumerate by hand.

```dot
"Signed deviation x" -> "Positive branch"
"Signed deviation x" -> "Negative branch"
"Positive branch" -> "ReLU x"
"Negative branch" -> "ReLU minus x"
"ReLU x" -> "Distance"
"ReLU minus x" -> "Distance"
"Distance" -> "Warning threshold"
```

## Worked example

Take a student whose usual start is 10 am. Starts at 7, 9, 10, 11 and 1 pm give deviations (-3,-1,0,1,3) hours. For -3 the hidden vector becomes (0,3). For 3 it is (3,0). Both give distance three. Subtract two from each distance and warn only for positive scores.

With one input coordinate, two hidden units and one output, the first weight has shape (2,1) in PyTorch and the second has shape (1,2). The program checks the hidden representation and then removes the nonlinearity using the same weights. The two opposing features cancel in that linear version.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `gen-deep.py` and run `python gen-deep.py` with Python 3.11 or newer.

```python
import torch
from torch import nn

x = torch.tensor([[-3.], [-1.], [0.], [1.], [3.]])
first = nn.Linear(1, 2, bias=False)
second = nn.Linear(2, 1)
with torch.no_grad():
    first.weight.copy_(torch.tensor([[1.], [-1.]]))
    second.weight.fill_(1.)
    second.bias.fill_(-2.)

model = nn.Sequential(first, nn.ReLU(), second)
with torch.inference_mode():
    hidden = torch.relu(first(x))
    scores = model(x)
    collapsed = second(first(x))
    assert hidden.shape == (5, 2) and scores.shape == (5, 1)
    torch.testing.assert_close(scores, x.abs() - 2)
    torch.testing.assert_close(collapsed, torch.full_like(x, -2))
    print("hidden extremes", hidden[[0, 4]].tolist())
    print("warnings", (scores[:, 0] > 0).tolist())
    print("linear only", collapsed[:, 0].tolist())
print("parameters", sum(p.numel() for p in model.parameters()))
```

```text
hidden extremes [[0.0, 3.0], [3.0, 0.0]]
warnings [True, False, False, False, True]
linear only [-2.0, -2.0, -2.0, -2.0, -2.0]
parameters 5
```

## Reading the result

Five parameters consist of two first-layer weights, two output weights and one output bias. Even with those parameters fixed, deleting ReLU changes every nonzero distance. A network with more layers can reuse intermediate features, but blindly stacking units can increase inference latency and overfitting.

For a batch of B examples with d inputs, h hidden coordinates and k outputs, the dense arithmetic is O(Bdh + Bhk). The hidden activation contains Bh numbers. Training normally retains additional intermediate tensors for the backward pass. Measure validation quality and inference latency against simpler features. The five synthetic rows illustrate a function. They cannot establish that this warning is useful for real learners. Allow personal schedules to remain local when the product can compute the result without exporting them.

## Interview questions

### Why can a single affine score fail this example?

Its value at zero is the average of its values at minus three and three. If both endpoints exceed the warning threshold, the midpoint does too.

### Does the hidden representation discard the original sign?

The pair preserves it because subtracting the negative branch from the positive branch recovers x. Adding the branches in the output then intentionally discards sign.

### How would you tell whether a deeper model is worth deploying?

Compare against a well-tuned simpler baseline on the same held-out users and workload. Include memory, response latency, calibration and performance on rare cases.

## Revision

Compose transformations deliberately. Nonlinear intermediate features enable new decision shapes, and a small explicit construction can reveal what a network can represent.
