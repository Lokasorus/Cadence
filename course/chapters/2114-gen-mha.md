{"id": "gen-mha", "p": "ai", "g": "Generative AI", "title": "Multi-head attention", "level": "Advanced", "tags": ["Split projected features into independent attention heads", "NLP"], "prerequisites": "Scaled dot-product attention, matrices and reshape", "related": ["gen-attention", "attention", "gen-matrices"], "sources": {"Vaswani et al. · Attention Is All You Need": "https://arxiv.org/abs/1706.03762", "PyTorch · MultiheadAttention": "https://docs.pytorch.org/docs/2.16/generated/torch.nn.MultiheadAttention.html"}, "date": "2027-01-01", "module": "NLP"}

## Split projected features into independent attention heads

One attention distribution has to use the same source weights for every coordinate of its value vector. Consider a reference to a book in a sentence containing several names and dates. Retrieving a person and a publication year may benefit from different source positions. Multi-head attention allows multiple distributions at each query, then mixes their results. The architecture permits specialization without assigning any head a guaranteed linguistic role.

## Follow the tensor axes

Start with a batch B, sequence length T and model width D. Linear projections for queries, keys and values each produce D channels in the common equal-width design. Split those channels into H groups of width d equal to D divided by H. Move the head axis in front of time. The resulting shape is (B,H,T,d). Multiplying queries by transposed keys now creates (B,H,T,T). Normalize each query over its permitted keys independently.

```math
A_h=\operatorname{softmax}(Q_h K_h^\top/\sqrt{d}+M),\qquad
Y=\operatorname{Concat}(A_1V_1,\ldots,A_HV_H)W_O
```

After value aggregation, transpose the head axis back beside its features for each position before flattening. Flattening in the wrong order can preserve the expected shape while mixing different tokens. The output projection combines channels and restores a common representation for the residual path.

```dot
"Width four" -> "Head 1, first pair"
"Width four" -> "Head 2, last pair"
"Head 1, first pair" -> "Score map 1"
"Head 2, last pair" -> "Score map 2"
"Score map 1" -> "Concatenate by token"
"Score map 2" -> "Concatenate by token"
"Concatenate by token" -> "Output projection"
```

## Worked example

Take two tokens with four coordinates each. In the first head their feature pairs are orthogonal and length two. In the second head both have the identical pair (1,0). With identity projections and no causal mask the first head should favor the matching token while the second splits its weight evenly. Verify the whole computation against a layer configured to the same parameters.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `gen-mha.py` and run `python gen-mha.py` with Python 3.11 or newer.

```python
import math
import torch
from torch import nn

x = torch.tensor([[[2., 0., 1., 0.], [0., 2., 1., 0.]]])
B, T, D = x.shape
H = 2
d = D // H
q = x.reshape(B, T, H, d).transpose(1, 2)
scores = q @ q.transpose(-2, -1) / math.sqrt(d)
weights = scores.softmax(dim=-1)
manual = (weights @ q).transpose(1, 2).reshape(B, T, D)
layer = nn.MultiheadAttention(D, H, bias=False, batch_first=True)
with torch.no_grad():
    layer.in_proj_weight.copy_(torch.eye(D).repeat(3, 1))
    layer.out_proj.weight.copy_(torch.eye(D))
    result, maps = layer(x, x, x, average_attn_weights=False)
assert torch.allclose(weights, maps, atol=1e-6)
assert torch.allclose(result, manual, atol=1e-6)
assert maps[0, 0, 0, 0] > .9 and maps[0, 1, 0, 0] == .5
for row in (maps[0, 0, 0], maps[0, 1, 0], result[0, 0]):
    print([round(v, 4) for v in row.tolist()])
```

```text
[0.9442, 0.0558]
[0.5, 0.5]
[1.8884, 0.1116, 1.0, 0.0]
```

## Reading the result

The first query in head one sees logits of four divided by the square root of two and zero. Its first two output coordinates are twice the resulting weights. Head two sees equal logits and averages identical values. The library's head-averaged view would hide this difference. The explicit flag keeps both maps.

## Compute and memory

At fixed D, the total work of the dense pairwise products scales like B times T squared times D. Splitting into more heads reduces width per head while increasing the number of maps. Materializing them requires BHT squared elements. Optimized kernels can avoid storing all scores. Requesting diagnostic weights may change the available execution paths. Projection work grows with T times D squared per sequence and can dominate for short inputs.

## Interview questions

### Why scale by the head width?

Under independent zero-mean unit-variance coordinates the dot product variance grows with the number of terms in that head. Dividing by its square root keeps the typical scale comparable.

### Must the heads have separate input sequences?

No. They can share the same sequence while their learned projections create different matching features and values. Identity projections here isolate the splitting mechanics.

### What if a causal mask is added?

The first token sees only itself in both heads and receives weight one there. The second can still use both tokens. Test the first row as a simple mask check.

## Revision

Split channels, transpose to separate heads, normalize over keys, aggregate values and reassemble by position. Compare per-head maps before trusting the final shape.
