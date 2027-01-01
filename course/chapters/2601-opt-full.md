{"id": "opt-full", "p": "ai", "g": "Generative AI", "title": "Full tuning", "level": "Intermediate", "tags": ["Adapt every trainable layer and measure what the model forgets", "Optimization"], "prerequisites": "Pretraining, supervised fine-tuning and gradients", "related": ["llm-sft", "gen-optimizers", "gen-fit"], "sources": {"Hugging Face · Fine-tuning": "https://huggingface.co/docs/transformers/en/training", "Hugging Face TRL · SFT Trainer": "https://huggingface.co/docs/trl/en/sft_trainer"}, "date": "2027-01-01", "module": "Optimization"}

## Adapt every trainable layer and measure what the model forgets

A support classifier trained on general messages must now distinguish two categories specific to a university. The input language is familiar, but the labels depend on new distinctions. Full fine-tuning initializes the model from an existing checkpoint and allows the optimizer to update all trainable model parameters on the new objective.

## Decide what can move

Suppose a model maps an input through an encoder and then a classifier. Training only the classifier changes the decision rule over a fixed representation. Full tuning can also move features inside the encoder. This flexibility can help when the original representation does not distinguish concepts the new task requires. It can also overwrite behavior that mattered to earlier users.

For an autoregressive language model, the training examples may use the answer-only label mask discussed in SFT. The mask decides which predictions contribute to loss. The trainable parameter set decides which weights can adapt. A prompt position with an ignored label can still influence gradients throughout the network.

## Budget for optimizer state

Let P be the number of trainable scalar weights. A simple accounting model with four bytes per weight, four per gradient and two four-byte Adam moment buffers costs about sixteen bytes per trainable scalar before activations. One billion scalars would require roughly 16 GB under those assumptions. Mixed precision, master copies, sharding and optimizer implementation can change this estimate. Always include activations and transient memory in a real budget.

```dot
"Source checkpoint" -> "Trainable encoder"
"Trainable encoder" -> "Trainable head"
"Trainable head" -> "Target loss"
"Target loss" -> "Update both layers"
"Update both layers" -> "Old and new tests"
```

## Worked example

Train a small two-layer neural network to classify a point by the sign of its first coordinate. Preserve that checkpoint, then adapt a copy to classify the sign of its second coordinate. Two of the four points have conflicting labels across tasks. Compare source and target accuracy before and after adaptation and verify that parameters in both layers change.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `opt-full.py` and run `python opt-full.py` with Python 3.11 or newer.

```python
import copy
import torch
from torch import nn

torch.manual_seed(7)
torch.set_num_threads(1)
x = torch.tensor([[-1.,-1.], [-1.,1.], [1.,-1.], [1.,1.]])
old = (x[:, 0] > 0).long()
new = (x[:, 1] > 0).long()
base = nn.Sequential(nn.Linear(2, 8), nn.Tanh(), nn.Linear(8, 2))

def train(model, labels, lr):
    model.train()
    opt = torch.optim.Adam(model.parameters(), lr=lr)
    for _ in range(160):
        loss = nn.functional.cross_entropy(model(x), labels)
        opt.zero_grad()
        loss.backward()
        opt.step()

@torch.no_grad()
def score(model):
    model.eval()
    pred = model(x).argmax(dim=1)
    return tuple(float((pred == y).float().mean()) for y in [old, new])

train(base, old, .04)
adapted = copy.deepcopy(base)
train(adapted, new, .025)
print("source and target", score(base), score(adapted))
changes = [not torch.allclose(a, b) for a, b in zip(base.parameters(), adapted.parameters())]
print("changed tensors", changes)
assert score(base) == (1., .5) and score(adapted) == (.5, 1.)
assert all(changes)
```

```text
source and target (1.0, 0.5) (0.5, 1.0)
changed tensors [True, True, True, True]
```

## Reading the result

The source model correctly classifies all four old labels. The adapted model correctly classifies all four new labels but only half the old ones. This is an intentionally conflicting exercise with no held-out generalization claim. The same point cannot have two different deterministic answers from a single classifier without an additional task signal.

In real adaptation, old and new capabilities may be compatible. Keep representative regression tests and consider mixing approved old examples into training. Where tasks conflict, supply a task marker or separate output heads. Preserve the original checkpoint and its tokenizer so an unsuccessful adaptation can be rolled back.

## Choose a training protocol

Set aside a validation split before tuning learning rate, batch size and update count. Use a conservative schedule and inspect validation curves, gradient norms and task-specific failures. Select a checkpoint using the new objective and minimum acceptable performance on existing capabilities. Evaluate once on a reserved test set.

## Interview questions

### Does full tuning guarantee that every weight changes?

It permits all trainable weights to receive updates. Unused paths, zero gradients or optimizer settings can leave particular values unchanged. Inspect trainable flags and actual update norms.

### Why keep a separate optimizer for adaptation?

Old momentum and adaptive statistics were estimated on a different objective. Starting fresh is a common controlled baseline. Resuming an interrupted run of the same objective instead requires its original optimizer state.

### Can adding more epochs fix the source regression here?

The labels conflict for identical inputs. More training on the second task cannot resolve that missing task signal. Change the input or task design first.

## Revision

Specify the objective and trainable set independently. Budget gradients and optimizer state, preserve the starting checkpoint and compare old and new behavior.
