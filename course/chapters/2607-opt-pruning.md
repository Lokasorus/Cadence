{"id": "opt-pruning", "p": "ai", "g": "Generative AI", "title": "Pruning", "level": "Intermediate", "tags": ["Remove weights or entire channels and verify the resulting computation", "Optimization"], "prerequisites": "Dense layers, weight matrices and model evaluation", "related": ["gen-network", "opt-quantization", "opt-distill"], "sources": {"PyTorch · Pruning tutorial": "https://docs.pytorch.org/tutorials/intermediate/pruning_tutorial.html", "PyTorch · Optimizing model parameters": "https://docs.pytorch.org/tutorials/beginner/basics/optimization_tutorial.html"}, "date": "2027-01-01", "module": "Optimization"}

## Remove weights or entire channels and verify the resulting computation

A model can have many small weights or redundant channels. Pruning removes selected connections or structures and then evaluates the new model. The goal may be a smaller representation, lower computation or both. Counting zeros is only the first step because a dense kernel usually processes every stored position.

## Choose the unit of removal

Unstructured magnitude pruning ranks individual weights by absolute value and masks the smallest. A 50 percent mask removes half the connections by count. The remaining nonzero pattern may be irregular. Sparse storage needs indices, and an accelerator may require a particular pattern to skip work efficiently.

Structured pruning removes complete channels, filters or attention heads. In a pair of linear layers separated by an elementwise activation, removing hidden unit j deletes row j of the first matrix, its bias and column j of the second matrix. Changing only one matrix breaks the shape contract. Residual additions, normalization and shared weights make the dependency analysis more involved in a full network.

```math
y=W_2\phi(W_1 x),\qquad
y_{\rm compact}=W_2[:,K]\,\phi(W_1[K,:]x)
```

K contains the kept unit indices. With an elementwise activation and no other channel interactions, the compact output matches masking the removed hidden activations before the second projection.

```dot
"Two inputs" -> "Four hidden units"
"Four hidden units" -> "Mask one channel"
"Mask one channel" -> "Keep rows 0, 1, 3"
"Mask one channel" -> "Keep columns 0, 1, 3"
"Keep rows 0, 1, 3" -> "Compact network"
"Keep columns 0, 1, 3" -> "Compact network"
```

## Worked example

The first matrix expands two inputs into four hidden channels. The third row has very small coefficients. Select it using the smallest row L1 norm, mask it and build a compact pair of matrices. Compare the compact output with both the masked network and the original unpruned network on two probes.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `opt-pruning.py` and run `python opt-pruning.py` with Python 3.11 or newer.

```python
import torch

W1 = torch.tensor([[1., 0.], [0., 1.], [.01, .02], [1., -1.]])
W2 = torch.tensor([[1., 2., 3., 1.], [-1., 1., 1., .5]])
x = torch.tensor([[2., 1.], [-1., 2.]])
remove = W1.abs().sum(dim=1).argmin().item()
keep = [i for i in range(len(W1)) if i != remove]
hidden = (x @ W1.T).relu()
original = hidden @ W2.T
masked = hidden.clone()
masked[:, remove] = 0.
masked_out = masked @ W2.T
first, second = W1[keep].clone(), W2[:, keep].clone()
compact = (x @ first.T).relu() @ second.T
assert torch.allclose(masked_out, compact)
assert not torch.allclose(original, compact)
print("removed", remove, "kept", keep)
print("weights", W1.numel()+W2.numel(), first.numel()+second.numel())
print("maximum change", round((original-compact).abs().max().item(), 3))
```

```text
removed 2 kept [0, 1, 3]
weights 16 12
maximum change 0.12
```

## Reading the result

The compact matrices hold twelve weights instead of sixteen. The removed activation for the first probe is 0.04. Its outgoing weight of three changes the first output by 0.12. Even small incoming weights can matter when later layers amplify them. Agreement with the masked computation establishes that the surgery was implemented correctly. Agreement with task requirements needs separate tests.

## Validate and recover

Rank importance on representative data, prune gradually where appropriate and allow a recovery fine-tuning stage. Magnitude is cheap but sensitive to scale. Two adjacent layers with a positively homogeneous activation can rescale a hidden channel and compensate in the next layer without changing the overall function. Activation or gradient information can provide useful additional evidence.

A pruning mask stored next to a dense parameter can increase checkpoint size. Removing the mask reparameterization can make zeros permanent while retaining the original dimensions. To claim a speedup, measure the actual compact or supported sparse representation with matched batch sizes and warmed kernels.

## Interview questions

### Why compare against both masked and original outputs?

The masked comparison checks the implementation of structural removal. The original comparison measures the numerical effect of the pruning decision.

### Could two individually harmless removals be harmful together?

Redundant units may cover for each other. Removing them simultaneously can erase the only remaining path for a feature. Evaluate the full proposed mask and recover incrementally.

### Why are residual connections a complication?

Both branches must still produce compatible shapes at the addition. Pruning channels on one side may require coordinated changes or an explicit projection on the other.

## Revision

Choose the removal unit, propagate shape changes to dependent layers and test compact equivalence. Benchmark a real execution path before claiming memory or latency gains.
