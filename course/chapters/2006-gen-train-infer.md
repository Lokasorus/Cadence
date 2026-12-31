{"id": "gen-train-infer", "p": "ai", "g": "Generative AI", "title": "Training and inference", "level": "Intermediate", "tags": ["Separate model behavior from gradient recording", "ML"], "prerequisites": "Neural networks, gradients and batches", "related": ["gen-deep", "gen-gradients", "gen-loss"], "sources": {"PyTorch · Autograd mechanics": "https://docs.pytorch.org/docs/2.16/notes/autograd.html", "PyTorch · Optimizing model parameters": "https://docs.pytorch.org/tutorials/beginner/basics/optimization_tutorial.html"}, "date": "2027-01-01", "module": "ML"}

## Separate model behavior from gradient recording

A team tests a classifier twice on the same input and sees different scores. It wraps prediction in a no-gradient block, yet the variation remains. Another team switches the model to evaluation mode and still observes tensors with gradient history. These outcomes come from two independent controls in PyTorch.

Training usually performs a forward pass, computes loss against labels, differentiates and updates parameters. Inference uses a fixed model to produce outputs for new inputs. Some layers behave differently in the two contexts. Dropout randomly removes activations during training and scales retained values to preserve their expectation. In evaluation it acts as an identity. Batch normalization with tracked running statistics typically uses batch statistics in training and saved statistics in evaluation.

## Identify the two switches

Calling `model.train()` or `model.eval()` changes the training flag on modules and their registered children. Layers that consult this flag can change behavior. It does not determine whether PyTorch records a graph for automatic differentiation. A gradient-based explanation can deliberately use evaluation behavior while differentiating a prediction with respect to its input.

`torch.no_grad()` suppresses ordinary reverse-mode recording inside its context. `torch.inference_mode()` removes more bookkeeping and is suitable for pure inference when the resulting tensors will not need to participate in a later gradient-tracked computation. Neither context automatically changes the training flag of dropout or batch normalization.

Persist the model's trained parameters, necessary buffers and data-processing configuration. A vocabulary order, label mapping or normalization change can alter results even when the weight tensors load correctly. Bundle a small set of input-output checks with the model release and test them before routing production traffic.

```dot
"Input batch" -> "Module behavior"
"Train or eval" -> "Module behavior"
"Module behavior" -> "Forward result"
"Gradient context" -> "Record graph or skip"
"Forward result" -> "Record graph or skip"
```

## Worked example

Use a two-feature linear model with weights (1,1) and a row (2,4). With dropout disabled the score is six. With training dropout probability one half, each retained input doubles. The possible outputs are zero, four, eight and twelve. Their expectation under independent masks is six. Switching off gradient recording alone leaves those training-time possibilities intact.

For a deterministic update, use a separate training fixture without dropout. At initial output six and target two, squared error is sixteen. Its derivative with respect to the prediction is eight, so the weight gradients are (16,32). A step of 0.01 moves weights to (0.84,0.68). The new score is 4.4, closer to the target.

The program verifies the possible dropout outcomes and then saves and reloads a trained state dictionary in memory. A seed makes the training sample reproducible without relying on a particular mask sequence in the published output.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `gen-train-infer.py` and run `python gen-train-infer.py` with Python 3.11 or newer.

```python
import io
import torch
from torch import nn

torch.manual_seed(7)
x = torch.tensor([[2., 4.]])
net = nn.Sequential(nn.Dropout(0.5), nn.Linear(2, 1, bias=False))
with torch.no_grad():
    net[1].weight.fill_(1.)
net.train()
with torch.no_grad():
    samples = net(x.repeat(128, 1))
assert not samples.requires_grad
assert set(samples.flatten().tolist()) <= {0., 4., 8., 12.}
print("training flag", net.training, "graph", samples.requires_grad)

net.eval()
score = net(x)
assert score.item() == 6 and score.requires_grad
print("evaluation flag", net.training, "graph", score.requires_grad)
layer = net[1]
optimizer = torch.optim.SGD(layer.parameters(), lr=0.01)
optimizer.zero_grad(set_to_none=True)
loss = (layer(x) - 2).square().mean()
loss.backward()
torch.testing.assert_close(layer.weight.grad, torch.tensor([[16., 32.]]))
optimizer.step()

buffer = io.BytesIO()
torch.save(net.state_dict(), buffer)
buffer.seek(0)
restored = nn.Sequential(nn.Dropout(0.5), nn.Linear(2, 1, bias=False))
restored.load_state_dict(torch.load(buffer, weights_only=True))
restored.eval()
with torch.inference_mode():
    prediction = restored(x)
    torch.testing.assert_close(prediction, net(x))
    print("restored", round(prediction.item(), 2), "graph", prediction.requires_grad)
```

```text
training flag True graph False
evaluation flag False graph True
restored 4.4 graph False
```

## Reading the result

The first output has training behavior without a graph. The second has evaluation behavior with a graph. A linear layer behaves the same in either mode, so the explicit optimizer update works. The restored network is explicitly set to evaluation mode because the state dictionary contains model state and does not select the desired runtime behavior.

Inference avoids training gradients and optimizer state. A dense B by d input projected to h dimensions still costs O(Bdh) forward arithmetic. Larger batches can improve throughput but add waiting time and memory. Evaluate accuracy, tail latency and numerical agreement with the reference implementation. Protect checkpoints and load only trusted artifacts. Logging real input tensors can expose personal data.

## Interview questions

### Does evaluation mode freeze a model's parameters?

It changes module behavior. Parameters can still receive gradients and be updated if an optimizer runs.

### Why might a restored model disagree even with identical tensors?

Dropout mode, preprocessing, feature order, precision and label mapping can differ. Compare intermediate outputs using a small known example.

### When would inference need gradients?

Input sensitivity analysis and some attribution methods differentiate model outputs while using evaluation behavior. Keep gradient recording enabled for those calculations and avoid updating weights.

## Revision

Control module mode and autograd independently. Save the preprocessing contract with the weights, restore explicitly and verify outputs in the actual serving configuration.
