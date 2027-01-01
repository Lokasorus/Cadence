{"id": "opt-qlora", "p": "ai", "g": "Generative AI", "title": "QLoRA", "level": "Advanced", "tags": ["Backpropagate through a frozen four-bit base into adapters", "Optimization"], "prerequisites": "LoRA factors, quantization scales and gradients", "related": ["opt-lora", "opt-peft"], "sources": {"Dettmers et al. · QLoRA": "https://arxiv.org/abs/2305.14314", "Hugging Face PEFT · Quantization": "https://huggingface.co/docs/peft/en/developer_guides/quantization", "Hugging Face · Bitsandbytes": "https://huggingface.co/docs/transformers/en/quantization/bitsandbytes"}, "date": "2027-01-01", "module": "Optimization"}

## Backpropagate through a frozen four-bit base into adapters

A large model may remain too big for a training device even after gradients and optimizer states for its base weights are removed. QLoRA combines a low-bit frozen base with trainable low-rank adapters. The base is stored compactly. Computation uses values reconstructed at a suitable higher precision. The adapter weights, gradients and optimizer state have their own precision choices.

## Distinguish storage from arithmetic

Group weights into blocks and associate each block with scale information. Four bits allow sixteen codes. Two codes can fit in a byte. A lookup table maps each code to a representable level, then the block scale restores its approximate magnitude. Quantizing those scales as well is called double quantization. It reduces metadata overhead while introducing another approximation.

QLoRA introduced the use of NormalFloat 4 for normally distributed weights, double quantization and paged optimizers to manage memory spikes. The controlled example below uses symmetric uniform four-bit codes with one unused code and one scale per row. This exposes packing and the learning path on CPU. It does not implement NF4, nested quantization or paged optimizer behavior.

```math
y=\operatorname{dequantize}(Q(W_0))x+BAx
```

Treat the reconstructed base as a constant in the parameter update. Its multiplication still contributes to the hidden-state gradient when earlier layers require it. The adapter can learn a task correction that also partly compensates for approximation error.

```dot
"Full base" -> "Pack 4-bit codes"
"Pack 4-bit codes" -> "Frozen reconstruction"
"Input" -> "Frozen reconstruction"
"Input" -> "Trainable A and B"
"Frozen reconstruction" -> "Sum"
"Trainable A and B" -> "Sum"
```

## Worked example

Pack eight weights into four bytes. For each row divide by its absolute maximum divided by seven and round to signed codes between minus seven and seven. Shift the codes upward by seven for storage. The low nibble stores the first code of each pair and the high nibble stores the next. Decode and train a rank-one update on a known target.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `opt-qlora.py` and run `python opt-qlora.py` with Python 3.11 or newer.

```python
import torch
from torch import nn

torch.set_num_threads(1)
W = torch.tensor([[1., .23, -.58, .4], [0., 0., 0., 0.]])
scale = W.abs().amax(dim=1, keepdim=True) / 7
scale = torch.where(scale == 0, torch.ones_like(scale), scale)
codes = ((W / scale).round().clamp(-7, 7) + 7).to(torch.uint8)
packed = codes[:, ::2] | (codes[:, 1::2] << 4)
restored = torch.stack((packed & 15, packed >> 4), dim=2).flatten(1)
base = (restored.float() - 7) * scale
assert torch.equal(codes, restored)
assert torch.all((base - W).abs() <= scale / 2 + 1e-6)
A = nn.Parameter(torch.tensor([[1., 0., 0., 0.]]))
B = nn.Parameter(torch.zeros(2, 1))
x = torch.eye(4)
target = x @ W.T
target[0, 1] += 1.
opt = torch.optim.Adam([A, B], lr=.04)
snapshot = packed.clone()
for step in range(150):
    y = x @ base.T + (x @ A.T) @ B.T
    loss = (y - target).square().mean()
    if step == 0:
        initial = loss.item()
    opt.zero_grad()
    loss.backward()
    opt.step()
print("code bytes", packed.numel(), "scale bytes", scale.numel()*scale.element_size())
print("improved", loss.item() < initial / 10)
assert loss.item() < initial / 10
assert torch.equal(snapshot, packed) and not base.requires_grad
```

```text
code bytes 4 scale bytes 8
improved True
```

## Reading the result

The all-zero row uses a fallback scale of one. Its stored codes are seven, which decode to zero. The first row's values generally do not round-trip exactly. With this uniform grid and no clipping beyond the row maximum, the absolute error stays within roughly half a scale step.

The four code bytes need eight additional bytes for two floating-point scales. Metadata dominates this tiny example. Larger blocks reduce scale overhead but make an isolated large value influence more weights. The demonstration retains W and the complete decoded base for inspection. A memory-efficient implementation reconstructs blocks inside an appropriate kernel and avoids keeping all these copies.

## Check the deployment path

Compare the adapted quantized model with its own reference outputs before any merge. Merging into full precision and quantizing again can change results. Measure memory, latency and held-out quality on the intended hardware. Frozen four-bit base storage does not imply that training uses only four bits per parameter overall.

## Interview questions

### Why keep the adapter in higher precision?

Its updates can be much smaller than the distance between base code levels. Higher precision supports gradient-based optimization while the quantized base stays fixed.

### Is the uniform quantizer here equivalent to NF4?

No. The code spacing here is uniform and uses fifteen levels. NF4 uses a nonuniform codebook designed for a particular weight distribution. Their reconstruction errors differ.

### Where can memory pressure remain?

Long-sequence activations, temporary reconstructions, attention buffers and trainable optimizer states can consume substantial space. Profile peak memory for actual sequence lengths and batches.

## Revision

Separate packed storage, scale metadata, computation precision and trainable state. Preserve the frozen codes and verify the adapter under the actual deployment quantizer.
