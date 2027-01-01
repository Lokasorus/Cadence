{"id": "gen-transformer", "p": "ai", "g": "Generative AI", "title": "Transformers", "level": "Advanced", "tags": ["Assemble a Transformer block from two residual updates", "NLP"], "prerequisites": "Attention heads, residual addition, activation functions and normalization", "related": ["gen-mha", "gen-position", "gen-network"], "sources": {"Vaswani et al. · Attention Is All You Need": "https://arxiv.org/abs/1706.03762", "PyTorch · Transformer": "https://docs.pytorch.org/docs/2.16/generated/torch.nn.Transformer.html"}, "date": "2027-01-01", "module": "NLP"}

## Assemble a Transformer block from two residual updates

A position in a sentence needs information from other positions and a way to transform the information it receives. A Transformer block separates these jobs. Attention mixes values across positions. A feed-forward network mixes channels within each position using parameters shared across the sequence. Stacking blocks lets a later attention layer compare features that already incorporate earlier context.

## Follow the residual stream

Take an input X with shape (batch,time,width) that already contains positional information. In a pre-normalization block, normalize each token's channels, compute attention and add the result to X. Normalize again using a separate set of parameters, apply two linear maps separated by a nonlinearity, then add back to the intermediate state. Both branches must return the original width.

```math
U=X+\operatorname{Attention}(\operatorname{LN}_1(X)),\qquad
Y=U+W_2\phi(W_1\operatorname{LN}_2(U)+b_1)+b_2
```

The feed-forward equation uses column-vector notation per position. Layer normalization uses a token's own channel statistics, a stabilizing epsilon and a learned scale and shift. It does not average future tokens into earlier ones. The additive path gives gradients a direct route around each branch. The original Transformer used post-normalization. Switching the placement changes the function even with the same parameter shapes.

```dot
"Input X" -> "Norm and attention"
"Input X" -> "Sum U"
"Norm and attention" -> "Sum U"
"Sum U" -> "Norm and MLP"
"Sum U" -> "Sum Y"
"Norm and MLP" -> "Sum Y"
```

## Worked example

Build a pre-normalized encoder layer with width four, two attention heads and feed-forward width eight. Give it a sequence of three rows. Reassemble the layer from its public submodules using the same learned weights, then check equality. Next zero just the final projection of each branch. With both updates suppressed, the block should act as an identity.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `gen-transformer.py` and run `python gen-transformer.py` with Python 3.11 or newer.

```python
import torch
from torch import nn

torch.manual_seed(7)
block = nn.TransformerEncoderLayer(
    d_model=4, nhead=2, dim_feedforward=8, dropout=0.,
    activation="gelu", batch_first=True, norm_first=True)
block.eval()
x = torch.tensor([[[1., 0., 2., 0.], [2., 1., 0., 1.],
                   [0., 3., 1., 0.]]])
z = block.norm1(x)
mix, _ = block.self_attn(z, z, z, need_weights=False)
u = x + mix
hidden = block.activation(block.linear1(block.norm2(u)))
manual = u + block.linear2(hidden)
actual = block(x)
print(tuple(hidden.shape), tuple(actual.shape))
print("matches", torch.allclose(manual, actual, atol=1e-6))
assert torch.allclose(manual, actual, atol=1e-6)
assert not torch.allclose(actual, x)
with torch.no_grad():
    for projection in (block.self_attn.out_proj, block.linear2):
        projection.weight.zero_()
        projection.bias.zero_()
    residual = block(x)
print("identity", torch.equal(residual, x))
assert torch.equal(residual, x)
```

```text
(1, 3, 8) (1, 3, 4)
matches True
identity True
```

## Reading the result

The intermediate MLP has eight channels. Its second projection returns four so the sum is defined. Attention and the MLP still execute after the ablation, but their projected contributions vanish. Zeroing only the weights would leave a bias contribution. A post-normalized block could still transform the residual through normalization.

## Cost of a layer

At model width D, feed-forward width F and sequence length T, the four attention projections use roughly four D squared weights. The dense MLP uses two DF. The pairwise attention products cost order T squared times D while the MLP costs order TDF. Which is more expensive depends strongly on sequence length. Memory also depends on kernel choice and whether activations must be saved for training.

This block has no positional input logic, vocabulary table or language-model head. Its input stands for already prepared vectors. It uses unrestricted attention. Supplying a causal mask would change the dependencies without changing the residual structure.

## Interview questions

### Why include a nonlinear activation?

Composing two affine projections alone collapses into a single affine transformation. A nonlinear intermediate layer lets the branch express conditional feature interactions.

### Does changing the number of heads change the MLP width?

The MLP is configured separately. Equal-width heads must divide the model width in this module, while the intermediate MLP can expand to another width.

### Why disable dropout during the comparison?

Two independent forward calls can sample different masks in training. Fixing the seed once does not make consecutive draws identical. Evaluation mode and zero dropout isolate the algebra.

## Revision

Distinguish mixing across time from transformation across channels. Track residual widths, normalization placement and the visibility mask separately.
