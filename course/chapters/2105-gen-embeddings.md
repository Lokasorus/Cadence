{"id": "gen-embeddings", "p": "ai", "g": "Generative AI", "title": "Embeddings", "level": "Intermediate", "tags": ["Trace one repeated token through a trainable lookup table", "NLP"], "prerequisites": "Matrix indexing, gradients and token IDs", "related": ["gen-tokenization", "gen-matrices", "gen-gradients", "cosine"], "sources": {"PyTorch · Embedding": "https://docs.pytorch.org/docs/2.16/generated/torch.nn.Embedding.html", "NumPy · Matrix product": "https://numpy.org/doc/stable/reference/generated/numpy.matmul.html"}, "date": "2027-01-01", "module": "NLP"}

## Trace one repeated token through a trainable lookup table

Suppose our vocabulary assigns rain ID 8 and cloud ID 9. Changing the ID of cloud to 900 would have no linguistic significance. Feeding the ID directly as a numerical feature would introduce an artificial ordering. An embedding gives each identity a row of learned coordinates. Later layers decide how to use those coordinates.

For vocabulary size V and width d, store a matrix E of shape (V,d). Selecting row i is algebraically equivalent to multiplying a one-hot row vector by E. Indexing avoids constructing V mostly empty cells. A batch of B sequences of length T becomes a tensor of shape (B,T,d). Positions and the effects of neighbors still need to be supplied by other operations.

```math
x_t=e_{i_t}^{\mathsf T} E,\qquad
\frac{\partial L}{\partial E_j}=\sum_{t:i_t=j}\frac{\partial L}{\partial x_t}
```

## One parameter can have many uses

During the backward pass every occurrence of the same ID contributes to its row. The formula assumes ordinary lookup without frequency scaling or padding exclusions. If two uses pull in opposite directions they can cancel. An unused row receives no gradient from these lookups. Weight decay or an output projection sharing the table can still affect it.

Padding is a deliberate exception. The input lookup can exclude a reserved row from gradient accumulation. A downstream average must separately exclude padded steps from its denominator. Keeping zeros in a sum does nothing to correct a wrong divisor.

```dot
"IDs 2, 1, 2, 0" -> "Rows C, B, C, PAD"
"Rows C, B, C, PAD" -> "Sum valid rows"
"Sum valid rows" -> "Backpropagate"
"Backpropagate" -> "C twice, B once"
```

## Worked example

Use four rows of width two. Row one is (1,0) and row two is (0,2). Gathering 2,1,2,0 gives a valid sum of (1,4). The score weights the first coordinate by two and the second by minus one. Its derivative at each valid occurrence is (2,-1). Row two sees two copies of that derivative.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `gen-embeddings.py` and run `python gen-embeddings.py` with Python 3.11 or newer.

```python
import torch
from torch import nn

weights = torch.tensor([[0., 0.], [1., 0.], [0., 2.], [3., 3.]])
table = nn.Embedding.from_pretrained(weights.clone(), freeze=False,
                                    padding_idx=0)
ids = torch.tensor([[2, 1, 2, 0]])
values = table(ids)
valid = ids.ne(0)
total = (values * valid.unsqueeze(-1)).sum(dim=1)
mean = total / valid.sum(dim=1, keepdim=True).clamp_min(1)
print(tuple(values.shape), total.tolist())
print([round(v, 3) for v in mean[0].tolist()])
score = total @ torch.tensor([2., -1.])
score.sum().backward()
grad = table.weight.grad
print(grad.tolist())
assert torch.equal(grad[2], 2 * grad[1])
assert grad[[0, 3]].count_nonzero().item() == 0
assert torch.equal(values[0, 0], values[0, 2])
```

```text
(1, 4, 2) [[1.0, 4.0]]
[0.333, 1.333]
[[0.0, 0.0], [2.0, -1.0], [4.0, -2.0], [0.0, 0.0]]
```

## Reading the result

The leading dimension of one is the batch size. The extra trailing dimension on the mask broadcasts one validity flag across both coordinates. Clamping the divisor maps an all-padding row to zeros here. A retrieval system should mark it empty before attempting cosine normalization.

## Size and interpretation

A vocabulary of 50,000 rows at width 768 contains 38.4 million scalar parameters. Two bytes per weight occupy 76.8 MB in decimal units before gradients, optimizer state or temporary activations. Gathering T rows reads about T times d elements per sequence. Computing a full vocabulary distribution at every step involves much more work.

The hand-set values demonstrate mechanics. Meaningful geometry comes from training. A translation objective and a recommendation objective can place the same labels in different neighborhoods. Test the resulting geometry against the intended task and keep the tokenizer and table version together.

## Interview questions

### What breaks if two token IDs swap?

The model reads a valid row with the wrong learned meaning. Shape tests still pass. Compare a fixed string's token IDs and embedding result after loading a model bundle.

### Can two occurrences of bank have distinct embeddings?

The raw lookup is identical for equal IDs. Position information and subsequent contextual layers can transform them differently depending on their neighbors.

### Why can sparse gradients help?

A small batch might touch very few vocabulary rows. Representing only those updates can reduce gradient storage, but the optimizer must support sparse gradients and the table itself still occupies memory.

## Revision

IDs label rows. Lookups add a feature dimension, repeated uses accumulate derivatives and padding needs explicit treatment in both lookup and aggregation.
