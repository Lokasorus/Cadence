{"id": "gen-network", "p": "ai", "g": "Generative AI", "title": "Neural networks", "level": "Intermediate", "tags": ["Follow a small classifier from two inputs to one decision", "ML"], "prerequisites": "Affine layers, activation functions and binary labels", "related": ["gen-deep", "gen-gradients", "gen-loss"], "sources": {"Dive into Deep Learning · Multilayer perceptrons": "https://d2l.ai/chapter_multilayer-perceptrons/mlp.html", "PyTorch · Optimizing model parameters": "https://docs.pytorch.org/tutorials/beginner/basics/optimization_tutorial.html", "Dive into Deep Learning · Backpropagation": "https://d2l.ai/chapter_multilayer-perceptrons/backprop.html"}, "date": "2027-01-01", "module": "ML"}

## Follow a small classifier from two inputs to one decision

A signal should appear when exactly one of two devices has an unsynchronized draft. If both have a draft, the interface should instead display a separate conflict workflow. This exclusive-or rule is a useful teaching problem because a single linear threshold cannot mark the two opposite corners of a square while rejecting the other two.

A neuron computes a weighted sum of input coordinates, adds a bias and applies an activation. A layer evaluates several neurons on the same input. A feed-forward network passes their outputs to another layer. Hidden units can learn intermediate features that make the final boundary simpler. A binary output layer can return one unrestricted score called a logit. Applying a sigmoid maps the logit into the interval from zero to one.

## Construct the hidden representation

For binary inputs a and b, let the first hidden unit return the positive part of a minus b. The second returns the positive part of b minus a. If both inputs are equal the two units are zero. When only one input is active, precisely one unit is one. Summing the hidden values now gives the desired decision as a linear function of the new representation.

```math
h_1=\max(0,a-b),\qquad h_2=\max(0,b-a)
```

```math
z=4h_1+4h_2-2,\qquad p=\frac{1}{1+e^{-z}}
```

The score is negative two for equal inputs and positive two for different inputs. A zero logit threshold is equivalent to a probability threshold of one half. The numerical confidence here comes from chosen weights. It is not an empirically calibrated probability of a user-facing event.

```dot
"Input a" -> "Positive a minus b"
"Input b" -> "Positive a minus b"
"Input a" -> "Positive b minus a"
"Input b" -> "Positive b minus a"
"Positive a minus b" -> "Output logit"
"Positive b minus a" -> "Output logit"
"Output logit" -> "Sigmoid"
```

## Worked example

For input (1,0), the first layer computes (1,-1) and the ReLU produces (1,0). The output is four times one minus two, giving two. Its sigmoid is about 0.881. For (1,1), both differences vanish. The output is minus two with probability about 0.119. A single batch can test all four combinations.

The first affine layer has four weights and two biases. The output layer has two weights and one bias. The network therefore has nine adjustable scalars before freezing even though the handcrafted hidden biases begin at zero. The code verifies the constructed network and takes one gradient step on binary cross entropy with the hidden feature extractor frozen. The decision rule is already correct, so the step changes the margin rather than improving accuracy.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `gen-network.py` and run `python gen-network.py` with Python 3.11 or newer.

```python
import torch
from torch import nn

x = torch.tensor([[0., 0.], [0., 1.], [1., 0.], [1., 1.]])
y = torch.tensor([[0.], [1.], [1.], [0.]])
net = nn.Sequential(nn.Linear(2, 2), nn.ReLU(), nn.Linear(2, 1))
with torch.no_grad():
    net[0].weight.copy_(torch.tensor([[1., -1.], [-1., 1.]]))
    net[0].bias.zero_()
    net[2].weight.fill_(4.)
    net[2].bias.fill_(-2.)

net[0].requires_grad_(False)
hidden = net[:2](x)
logits = net(x)
assert hidden.shape == (4, 2) and logits.shape == y.shape
torch.testing.assert_close((logits > 0).float(), y)
print("parameters", sum(p.numel() for p in net.parameters()))
print("hidden", hidden.detach().tolist())
print("probabilities", [round(v, 3) for v in logits.sigmoid().flatten().tolist()])

criterion = nn.BCEWithLogitsLoss()
optimizer = torch.optim.SGD(net[2].parameters(), lr=0.05)
optimizer.zero_grad(set_to_none=True)
before = criterion(logits, y)
before.backward()
optimizer.step()
with torch.no_grad():
    after = criterion(net(x), y)
    assert after < before
    print("lower loss", bool(after < before))
```

```text
parameters 9
hidden [[0.0, 0.0], [0.0, 1.0], [1.0, 0.0], [0.0, 0.0]]
probabilities [0.119, 0.881, 0.881, 0.119]
lower loss True
```

## Reading the result

The two hidden coordinates distinguish opposite input configurations. The output treats both as the same positive class. The combined loss consumes logits directly and handles the sigmoid internally. Applying sigmoid before this particular loss would change its input contract. The output-only update reduces loss even with all decisions already correct. Updating every layer in this particular construction can initially increase loss. The equal-input examples sit exactly at the ReLU corner, where the zero derivative misses what happens if an update makes both hidden biases positive. Freezing the hidden features isolates the output update.

For input dimension d and hidden width h, one output needs dh + h + h + 1 parameters in this architecture. A batch of B rows takes O(Bdh + Bh) arithmetic. In a real classifier choose thresholds according to validation costs, test calibration and evaluate previously unseen inputs. This toy problem exhausts its finite domain and is best implemented directly as a Boolean rule. It demonstrates representation, not a reason to replace simple deterministic code.

## Interview questions

### Why can one straight boundary fail exclusive-or?

The line segments joining each same-label pair intersect at their shared midpoint. An affine score there cannot be simultaneously above and below the threshold.

### Do two hidden units need to represent these particular differences?

No. Many weight arrangements produce the same four decisions. Swapping hidden units and their outgoing weights preserves the function.

### Why might loss improve while accuracy stays fixed?

Scores can move farther to the correct side of the threshold without changing any classification. Loss measures probability quality continuously while accuracy counts discrete decisions.

## Revision

Trace one row through affine operations, activations and logits. Count bias terms, match the loss to the output and check both scores and final decisions.
