{"id": "opt-inference", "p": "ai", "g": "Generative AI", "title": "Inference", "level": "Intermediate", "tags": ["Separate evaluation behavior from gradient bookkeeping", "Optimization"], "prerequisites": "Model modes, dropout, gradients and decoding", "related": ["gen-train-infer", "gen-gpt", "opt-kv"], "sources": {"PyTorch · Inference mode": "https://docs.pytorch.org/docs/2.16/generated/torch.autograd.grad_mode.inference_mode.html", "Hugging Face · Text generation": "https://huggingface.co/docs/transformers/en/llm_tutorial", "PyTorch · Saving and loading models": "https://docs.pytorch.org/tutorials/beginner/saving_loading_models.html"}, "date": "2027-01-01", "module": "Optimization"}

## Separate evaluation behavior from gradient bookkeeping

A service loads a trained model and calls it twice with the same input. The scores differ, and memory grows while the service keeps a history of outputs. Two independent issues can be present. Training-specific layers may still be active, and recorded computation graphs may remain reachable through the saved tensors.

## Configure two different controls

In PyTorch, calling `model.eval()` changes the training flag on the module and its children. Layers such as dropout and batch normalization consult that flag. Dropout becomes an identity during evaluation, and ordinary batch normalization can use accumulated running statistics. Setting the flag does not prevent automatic differentiation.

An inference-mode context suppresses gradient recording and additional autograd bookkeeping. It does not automatically switch dropout to evaluation behavior. Inference tensors have restrictions when reused in later gradient-tracked calculations. Use a suitable no-gradient context or a fresh tensor outside inference mode when later training computations require it.

The decoding policy is a third independent control. Even with fixed evaluation logits, categorical sampling can produce different tokens while greedy selection chooses a maximum. Separating these controls helps diagnose variability.

```dot
"Loaded checkpoint" -> "Set eval mode"
"Set eval mode" -> "Enter inference mode"
"Enter inference mode" -> "Compute logits"
"Compute logits" -> "Select next token"
"Select next token" -> "Stop or continue"
```

## Worked example

Build a projection after dropout. Give the first output row four weights of one and the second four weights of minus one. With an input of four ones, the evaluation logits should be four and minus four. First run training-mode dropout inside inference mode. Then switch to evaluation mode with gradients enabled. Finally use both controls and compare repeated outputs.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `opt-inference.py` and run `python opt-inference.py` with Python 3.11 or newer.

```python
import torch
from torch import nn

torch.manual_seed(9)
net = nn.Sequential(nn.Dropout(.5), nn.Linear(4, 2, bias=False))
with torch.no_grad():
    net[1].weight.copy_(torch.tensor([[1.]*4, [-1.]*4]))
x = torch.ones(32, 4)
net.train()
with torch.inference_mode():
    train_scores = net(x)
print("dropout varies", bool(train_scores[:, 0].unique().numel() > 1))
net.eval()
tracked = net(x)
print("eval records gradients", tracked.requires_grad)

@torch.inference_mode()
def classify(rows):
    scores = net(rows)
    return scores, scores.argmax(dim=-1)

scores, labels = classify(x)
again, _ = classify(x)
print(scores[0].tolist(), labels.unique().tolist())
assert torch.equal(scores, again) and torch.equal(scores, tracked.detach())
assert not scores.requires_grad and tracked.requires_grad
assert not train_scores.requires_grad
assert scores[0].tolist() == [4., -4.]
```

```text
dropout varies True
eval records gradients True
[4.0, -4.0] [0]
```

## Reading the result

Training-mode dropout randomly suppresses features and rescales survivors. With evaluation enabled the deterministic projection sees all four inputs. The tracked call still has a gradient history because its trainable weight participates in the operation. The final inference call agrees numerically and avoids that history. The class decision uses argmax on raw scores because softmax would preserve the order.

## Measure inference without confusing stages

Warm up the selected backend, then measure preprocessing, queueing, model execution, decoding and response serialization separately. Accelerators can schedule work asynchronously. Use appropriate device events or synchronization when measuring elapsed execution time. Compare inputs of similar lengths and include peak memory and tail latency.

For a generation service separate prompt processing from incremental decoding. A change that speeds one stage may have little effect on the other. Retain compact diagnostics rather than full logits or device tensors for every request. Use a fixed validation corpus to check output differences when changing precision or kernels.

## Interview questions

### Can evaluation mode still be useful during gradient computation?

Yes. A sensitivity analysis may require deterministic model behavior while differentiating a score with respect to an input. Evaluation and differentiation are independent decisions.

### Why can a list of outputs hold memory?

A tracked tensor can keep its computation history and saved intermediate values reachable. For logging, extract the required scalar or detach and transfer a small result to an appropriate storage location.

### Does greedy decoding make every environment bitwise reproducible?

A fixed tie rule resolves equal scores, but numerical kernels, precision and hardware can change close logits. Record the execution configuration and test tolerances.

## Revision

Set layer behavior and gradient recording separately, then choose the decoding policy. Verify numerical outputs before interpreting latency measurements.
