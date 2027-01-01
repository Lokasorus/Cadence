{"id": "opt-peft", "p": "ai", "g": "Generative AI", "title": "PEFT", "level": "Intermediate", "tags": ["Adapt a frozen network through a trainable bottleneck", "Optimization"], "prerequisites": "Trainable parameters, residual blocks and frozen representations", "related": ["opt-full", "gen-backprop", "gen-network"], "sources": {"Hugging Face PEFT · Low-rank adapters": "https://huggingface.co/docs/peft/en/conceptual_guides/adapter", "Hu et al. · LoRA": "https://arxiv.org/abs/2106.09685"}, "date": "2027-01-01", "module": "Optimization"}

## Adapt a frozen network through a trainable bottleneck

A shared model serves several departments. Each needs different terminology, and maintaining a full duplicate of the base weights for every department is costly. Parameter-efficient fine-tuning (PEFT) adapts a limited set of parameters while reusing most of the original model. The chosen adaptation method determines which changes the model can express.

A bottleneck adapter projects a d-dimensional vector down to a smaller width r, applies a nonlinearity and projects back to d. Add the correction to the existing representation. Initializing the up projection to zero makes the adapter start as an identity residual. With no biases, the two trainable matrices contain 2dr parameters.

```math
h'=h+W_{\rm up}\phi(W_{\rm down}h)
```

## Compare several PEFT families

A residual adapter introduces a small additional network. Low-rank adaptation represents a change to an existing linear weight through two factors. Prompt tuning optimizes additional input representations, and prefix methods can condition attention through learned states. Their storage, inference costs and points of influence differ. Count the actual tensors selected for training, including any separately trainable task head.

Freezing a parameter prevents optimization of that parameter. It does not always remove computation through its operation. If the loss depends on an adapter before a frozen projection, gradients still need to pass through that projection to reach the adapter. A blanket no-gradient region can accidentally cut the learning path.

```dot
"Frozen input map" -> "Hidden state"
"Hidden state" -> "Down, ReLU, up"
"Hidden state" -> "Residual sum"
"Down, ReLU, up" -> "Residual sum"
"Residual sum" -> "Frozen output map"
"Frozen output map" -> "Training loss"
```

## Worked example

Create a four-channel representation and a width-one adapter. The required correction adds twice the positive part of the first feature to the second. Fix the input and output maps to identity and freeze both. Initialize the down projection to read the first coordinate and the up projection to zero. Optimize only the two adapter matrices.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `opt-peft.py` and run `python opt-peft.py` with Python 3.11 or newer.

```python
import torch
from torch import nn

torch.set_num_threads(1)
before = nn.Linear(4, 4, bias=False)
after = nn.Linear(4, 4, bias=False)
down = nn.Linear(4, 1, bias=False)
up = nn.Linear(1, 4, bias=False)
with torch.no_grad():
    for layer in [before, after]:
        layer.weight.copy_(torch.eye(4))
        layer.requires_grad_(False)
    down.weight.copy_(torch.tensor([[1., 0., 0., 0.]]))
    up.weight.zero_()

x = torch.tensor([[1.,0.,0.,0.], [2.,0.,0.,0.], [-1.,0.,0.,0.]])
target = x.clone()
target[:, 1] = 2*x[:, 0].relu()
def predict(x):
    h = before(x)
    return after(h + up(down(h).relu()))

trainable = [down.weight, up.weight]
opt = torch.optim.SGD(trainable, lr=.1)
assert torch.equal(predict(x), x)
for step in range(120):
    loss = (predict(x) - target).square().mean()
    opt.zero_grad()
    loss.backward()
    if step == 0:
        assert down.weight.grad.abs().sum() == 0
        assert up.weight.grad.abs().sum() > 0
    opt.step()
print("trainable", sum(p.numel() for p in trainable))
print("matches", torch.allclose(predict(x), target, atol=1e-4))
assert torch.allclose(predict(x), target, atol=1e-4)
assert all(layer.weight.grad is None for layer in [before, after])
```

```text
trainable 8
matches True
```

## Reading the result

The adapter has eight trainable values. The two frozen projections contribute 32 more stored values. At the first backward pass the zero up matrix blocks the gradient reaching the down matrix. The up matrix still receives a gradient because the down projection produces nonzero activations. Later updates can adjust both.

A frozen output layer remains on the learning path. Running it under no-gradient execution would disconnect the prediction from the adapter. In larger models the activation memory needed for this path can dominate the small optimizer state. PEFT reduces trainable parameters without making the frozen weights or forward work disappear.

## Package and evaluate adapters

Save the adapter weights with their base model revision, target modules, preprocessing and adapter configuration. Test loading on the base model and compare outputs before deployment. When several adapters share a server, bind the requested adapter to each batch and isolate adapter-specific caches. Compare quality against full tuning under a matched data and evaluation budget.

## Interview questions

### Why avoid initializing both matrices to zero?

With a zero down projection and an activation that maps zero to zero, the up projection sees no signal. A zero up projection also blocks the down gradient. The pair can remain stuck.

### Can a tiny adapter learn every possible change?

A narrow bottleneck limits the correction space. Vary width and placement on development data and inspect tasks where the frozen representation discards required information.

### Which memory costs fall when fewer parameters train?

Gradient and optimizer state for frozen weights can be omitted. Base weights, compute buffers and activations needed for backpropagation can still account for substantial memory.

## Revision

Count the trainable correction, preserve the frozen gradient path and version each adapter with its exact base and target modules.
