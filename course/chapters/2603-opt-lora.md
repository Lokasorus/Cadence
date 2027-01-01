{"id": "opt-lora", "p": "ai", "g": "Generative AI", "title": "LoRA", "level": "Advanced", "tags": ["Learn a low-rank change to a linear layer and merge it for inference", "Optimization"], "prerequisites": "Matrix rank, linear layers and frozen weights", "related": ["opt-peft", "gen-matrices", "opt-full"], "sources": {"Hu et al. · LoRA": "https://arxiv.org/abs/2106.09685", "Hugging Face PEFT · LoRA": "https://huggingface.co/docs/peft/en/developer_guides/lora"}, "date": "2027-01-01", "module": "Optimization"}

## Learn a low-rank change to a linear layer and merge it for inference

A linear projection maps a vector of width n into m output features. Full tuning can change any of its mn coefficients independently. Low-rank adaptation (LoRA) freezes the original matrix and trains two smaller matrices whose product supplies an update. The assumption is that a useful adaptation may lie in a much smaller subspace than the full weight matrix.

Let A have r rows and n columns. Let B have m rows and r columns. Their product BA has shape m by n and rank at most r. For the original scaling convention a hyperparameter alpha sets a multiplier alpha divided by r. The result for a column input is

```math
y=W_0x+\frac{\alpha}{r}B(Ax),\qquad
P_{\rm adapter}=r(n+m)
```

A projection of shape 4096 by 4096 contains 16,777,216 weights. Rank eight uses 65,536 adapter values, about 0.39 percent of that projection's original count. This ratio applies to the selected layer. The overall trainable fraction depends on which projections and additional parameters are updated.

## Start from the base function

Initialize one factor with a nonzero distribution and the other at zero. Their product initially vanishes. With B zero, the derivative flowing into A contains B transposed and is initially zero, while B can learn from A's nonzero activations. Starting both factors at zero can block both gradients. The two-factor parameterization is not unique. Multiplying one factor by a nonzero scalar and dividing the other by it leaves the product unchanged.

```dot
"Input x" -> "Frozen W"
"Input x" -> "Rank r projection A"
"Rank r projection A" -> "B and scale"
"Frozen W" -> "Add outputs"
"B and scale" -> "Add outputs"
"Add outputs" -> "Adapted output"
```

## Worked example

Use a three-input, two-output layer with a known rank-one target correction. The second output change should be twice the first across every input. Use the three standard basis vectors to identify the entire matrix. Fit rank one and check whether an unseen input gives the same result before and after merging.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `opt-lora.py` and run `python opt-lora.py` with Python 3.11 or newer.

```python
import torch
from torch import nn

torch.set_num_threads(1)
W = torch.tensor([[1., 0., 0.], [0., 1., 0.]], dtype=torch.float64)
delta = W.new_tensor([[1., -1., .5], [2., -2., 1.]])
A = nn.Parameter(W.new_tensor([[.1, .2, .3]]))
B = nn.Parameter(W.new_zeros(2, 1))
scale = 2.
x = torch.eye(3, dtype=W.dtype)
target = x @ (W + delta).T
opt = torch.optim.Adam([A, B], lr=.06)

def adapted(rows):
    return rows @ W.T + scale * (rows @ A.T) @ B.T

for _ in range(400):
    loss = (adapted(x) - target).square().mean()
    opt.zero_grad()
    loss.backward()
    opt.step()

with torch.no_grad():
    update = scale * B @ A
    merged = W + update
    probe = W.new_tensor([[2., 1., 4.]])
    print("rank", torch.linalg.matrix_rank(update).item())
    print([round(v, 4) for v in adapted(probe)[0].tolist()])
    assert torch.allclose(update, delta, atol=1e-5)
    assert torch.allclose(adapted(probe), probe @ merged.T, atol=1e-9)
    assert W.grad is None
```

```text
rank 1
[5.0, 7.0]
```

## Reading the result

The test input produces a correction of three in the first channel and six in the second. The original projection contributes two and one. The final output is five and seven. The program uses row batches, so it transposes each weight during multiplication. Reversing A and B can produce a wrong shape or an unintended transformation.

## Serving choices

An unmerged adapter can be selected per request while sharing the base. A merged matrix avoids separate adapter operations for that projection. Validate in evaluation mode with dropout disabled and the intended precision. Do not apply the adapter a second time after merging. Low-precision rounding can make the two paths differ slightly, especially for quantized bases.

The example targets an exactly rank-one change. A general downstream task may need a higher rank or different layers. Compare ranks on a held-out set under a fixed update budget.

## Interview questions

### Can rank one represent an arbitrary two-by-three correction?

Its two output rows must be proportional when both are nonzero. A desired correction with independent rows requires rank at least two for that layer.

### How does alpha affect the forward pass?

Under this convention it scales the adapter contribution by alpha divided by rank. Changing rank at fixed alpha also changes the multiplier. Other scaling conventions exist, so save the configuration.

### Why save both factors instead of only the merged matrix?

The factors are compact and can be paired with the intended base for multiple deployments. A merged checkpoint is convenient for a dedicated model but includes the full projection.

## Revision

Track shapes, rank, scaling and which factor starts at zero. Check merged and unmerged outputs on the same inputs before serving.
