{"id": "gen-descent", "p": "ai", "g": "Generative AI", "title": "Gradient descent", "level": "Intermediate", "tags": ["Choose a step size by following the error through several updates", "Mathematics"], "prerequisites": "Gradients, squares and basic Python loops", "related": ["gen-gradients", "gen-calculus"], "sources": {"Dive into Deep Learning · Gradient descent": "https://d2l.ai/chapter_optimization/gd.html", "PyTorch · Optimizing model parameters": "https://docs.pytorch.org/tutorials/beginner/basics/optimization_tutorial.html", "PyTorch · Optimizers": "https://docs.pytorch.org/docs/2.16/optim.html"}, "date": "2027-01-01", "module": "Mathematics"}

## Choose a step size by following the error through several updates

A model predicts a scalar with one adjustable weight. At the starting value its gradient points toward increasing loss. Subtracting a multiple of that gradient gives a candidate improvement. The multiplier is the learning rate. A tiny multiplier can make training look frozen. A large one can send the next estimate past the best value and increase the loss.

Gradient descent repeats three operations. Evaluate an objective, compute the gradient at the current parameters and update the parameters using that gradient. Full-batch descent uses every training example in each estimate. Stochastic descent uses a randomly selected example and mini-batch descent uses a subset. Smaller batches often make individual steps cheaper and noisier. An epoch counts a pass over the training set, while a step is one parameter update.

```math
w_{t+1}=w_t-\eta\nabla L(w_t)
```

## Derive the stability interval for one quadratic

Consider the same loss as the calculus example, simplified to twice the square of w minus three. Its derivative is four times the signed distance from three. Define the error as e = w minus three. Subtracting three from both sides of the update gives a recurrence that tells us exactly what happens at the next step.

```math
L(w)=2(w-3)^2,\qquad e_{t+1}=(1-4\eta)e_t
```

Convergence from a nonzero error requires the absolute value of the multiplier to be smaller than one. Solving that inequality gives a learning rate strictly between zero and one half. At one quarter the multiplier is zero and the exact optimum is reached immediately. Above one quarter and below one half, the sign flips but the distance shrinks. At one half the loss remains constant while the weight oscillates.

```dot
"Compute prediction" -> "Evaluate loss"
"Evaluate loss" -> "Backward pass"
"Backward pass" -> "Subtract scaled gradient"
"Subtract scaled gradient" -> "Next parameters"
"Next parameters" -> "Compute prediction"
```

## Worked example

Start at zero. With learning rate 0.1 the first gradient is minus twelve. The update moves to 1.2, leaving error minus 1.8. The second update moves to 1.92. The absolute error shrinks by 0.6 per step, so the loss shrinks by its square, 0.36. With rate 0.4 the first move reaches 4.8 and the next moves back to 1.92. The same losses hide different trajectories.

The program compares manual updates to a real PyTorch stochastic gradient descent optimizer without momentum. Each training step clears previous gradients, computes loss from the current weight, runs the backward pass and calls the optimizer exactly once. It checks every step against the closed form.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `gen-descent.py` and run `python gen-descent.py` with Python 3.11 or newer.

```python
import torch

def train(rate, steps=4):
    weight = torch.nn.Parameter(torch.tensor(0., dtype=torch.float64))
    optimizer = torch.optim.SGD([weight], lr=rate)
    values = []
    for t in range(1, steps + 1):
        optimizer.zero_grad(set_to_none=True)
        loss = 2 * (weight - 3).square()
        loss.backward()
        optimizer.step()
        expected = 3 - 3 * (1 - 4*rate)**t
        assert abs(weight.item() - expected) < 1e-9
        values.append(round(weight.item(), 4))
    return values

for rate in (0.1, 0.25, 0.4, 0.5, 0.6):
    print(rate, train(rate))
assert train(0.25) == [3.] * 4
assert abs(train(0.6)[-1] - 3) > 3
```

```text
0.1 [1.2, 1.92, 2.352, 2.6112]
0.25 [3.0, 3.0, 3.0, 3.0]
0.4 [4.8, 1.92, 3.648, 2.6112]
0.5 [6.0, 0.0, 6.0, 0.0]
0.6 [7.2, -2.88, 11.232, -8.5248]
```

## Reading the result

The 0.25 run remains at three. The 0.5 run alternates between six and zero. The 0.6 run grows farther from three. A change of objective scale changes the useful learning-rate range. Multiplying the loss by ten multiplies its gradient by ten, so the previous update can be recovered by dividing the learning rate by ten in this plain descent example.

## Transfer the lesson to real training

A neural network has many directions with different curvature. One scalar learning rate can be conservative in a flat direction and aggressive in a steep direction. Normalize features, track gradient norms and inspect validation loss alongside training loss. A schedule may decrease the rate later to reduce noisy movement near a solution. Momentum and adaptive methods change the update dynamics, so this quadratic bound cannot be copied blindly.

For a dense batch with B rows and d features a linear prediction and its weight gradient both require O(Bd) work. Plain descent keeps one gradient per parameter. Training a larger model also stores activations and optimizer state. Budget experiments by processed examples or tokens, report the random seed and reserve a held-out set for evaluation.

## Interview questions

### Why subtract the gradient instead of adding it?

The gradient points toward greatest local increase under the usual Euclidean metric. Moving a sufficiently small distance in its negative direction reduces a smooth objective when the gradient is nonzero.

### Can a training loss rise during otherwise useful learning?

Yes. Mini-batches differ, and a step improving one batch can hurt the next. Inspect comparable averaged windows and held-out metrics before diagnosing divergence.

### Why can two trajectories have the same loss at every step?

This quadratic depends on squared distance. Positive and negative error multipliers with the same magnitude give identical loss decay even though only one crosses the optimum repeatedly.

## Revision

Inspect the error recurrence when possible. Separate update count from epochs, match learning rate to objective scale and monitor both training and validation behavior.
