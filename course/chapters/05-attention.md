{"id": "attention", "p": "ai", "g": "Generative AI", "title": "Causal self-attention from first principles", "level": "Intermediate", "tags": ["transformer", "softmax", "NumPy", "PyTorch"], "prerequisites": "Dot products, matrix shapes and exponentials", "related": ["checkpoint"], "sources": {"Attention Is All You Need": "https://arxiv.org/abs/1706.03762", "PyTorch · Scaled dot product attention": "https://docs.pytorch.org/docs/stable/generated/torch.nn.functional.scaled_dot_product_attention"}, "date": "2026-12-31", "requires": ["cosine"]}

## Which earlier words matter?

In “the keys beside the box are missing”, the plural verb agrees with keys even though box is closer. A fixed average of all preceding tokens loses that distinction. An attention head can assign different weights to earlier positions depending on the position asking the question. This is a mechanism the model can learn. A high weight alone does not prove that a head understands grammar.

Imagine searching a notebook. A **query** describes what would help now. A **key** is a label you compare against the query. A **value** is the information you actually bring back. In self-attention, all three sets come from the same sequence. Learned linear projections let one token ask one question, advertise a different property and contribute yet another vector.

## Shapes before arithmetic

Let X have one row per token, with T tokens and d features. Multiply X by three learned matrices to produce Q, K and V. For one head, Q and K have shape T by dₖ. V has shape T by dᵥ. Multiplying Q by the transpose of K produces a square matrix. Row i contains the compatibility of query i with every key j.

```math
A=\operatorname{softmax}_{\rm row}\left(\frac{QK^\top}{\sqrt{d_k}}+M\right),\qquad Y=AV
```

If the components of each vector are independent with zero mean and unit variance, the variance of a dot product grows roughly like dₖ. Dividing by its square root keeps the scale manageable. Large score gaps concentrate softmax mass on a single entry and can make learning less responsive to changes in the other scores.

In a decoder predicting the next token, row i may use columns up to and including i. Give future columns a mask value of negative infinity and allowed columns zero. Exponentiating a masked score then yields zero. Masking the weights after softmax without renormalizing would let forbidden tokens change the denominator.

```text
                  Key position
                 0    1    2
Query 0          ✓    ×    ×
Query 1          ✓    ✓    ×
Query 2          ✓    ✓    ✓
                 ↓ normalize each row
                 weights × values → one vector per query
```

```dot
"Token embeddings" -> {"Query" "Key" "Value"}
 {"Query" "Key"} -> "Scaled scores"
 "Scaled scores" -> "Causal mask" -> "Row softmax" -> "Weighted sum"
 "Value" -> "Weighted sum"
```



## Worked example

Use a single feature for the keys, so the scale is one. All three queries equal 1. Let the keys be 0, ln 2 and ln 3. The corresponding values are 6, 12 and 18. These are projected numbers chosen to make the exponentials easy to check by hand.

|Query|Allowed exponential weights|Normalized weights|Output|
|---|---|---|---:|
|0|1|1, 0, 0|6|
|1|1, 2|1/3, 2/3, 0|10|
|2|1, 2, 3|1/6, 2/6, 3/6|14|

At position 1 the result is (6 + 24)/3. At position 2 it becomes (6 + 24 + 54)/6. Every output lies between the smallest and largest visible value. That simple bound applies to this scalar weighted average before the output projection.

## Implementation

Use Python 3 with `python -m pip install numpy torch`. Save this as `head.py` and run `python head.py`. The arrays start after the learned projections. The final check compares the explicit calculation with PyTorch's built-in implementation on the CPU.

```python
import numpy as np
import torch
from torch.nn.functional import scaled_dot_product_attention

def causal(q, k, v):
    n, d = q.shape
    if not n or not d or k.shape != q.shape or v.shape[0] != n:
        raise ValueError("expected aligned, nonempty self-attention inputs")
    scores = (q @ k.T) / np.sqrt(d)
    future = np.triu(np.ones((n, n), dtype=bool), k=1)
    scores[future] = -np.inf
    weights = np.exp(scores - scores.max(axis=1, keepdims=True))
    weights /= weights.sum(axis=1, keepdims=True)
    return weights @ v, weights

q = np.ones((3, 1))
k = np.log([[1.], [2.], [3.]])
v = np.array([[6.], [12.], [18.]])
out, w = causal(q, k, v)
np.testing.assert_allclose(w.sum(axis=1), 1)
np.testing.assert_allclose(out[:, 0], [6, 10, 14])
changed = v.copy()
changed[-1] = 900
np.testing.assert_allclose(causal(q, k, changed)[0][:2], out[:2])
inputs = [torch.from_numpy(x)[None, None, :, :] for x in (q, k, v)]
reference = scaled_dot_product_attention(*inputs, is_causal=True, dropout_p=0.0)
np.testing.assert_allclose(reference[0, 0].numpy(), out)
print(out.ravel().round(3).tolist())
```

```text
[6.0, 10.0, 14.0]
```

## Reading the code

The upper triangle starts at diagonal offset one, keeping the current position visible. Subtracting the maximum valid score from every score in the row multiplies all exponentials by the same positive constant. It cancels during normalization and avoids exponent overflow. The check that changes only the final value tests the defining property of causality. A test of row sums alone would also pass for an unmasked model.

The PyTorch call adds leading batch and head dimensions of size one. In a real layer, multiple heads compute independent mixtures in parallel. Concatenating those mixtures and applying a learned output projection lets the next layer combine signals from different heads. Position information still has to enter the computation, for example by rotating the projected queries and keys as a function of position.

## Cost at inference

The two dense products cost O(T²dₖ + T²dᵥ) per head. The explicit score matrix uses O(T²) storage. With 4,096 positions and two bytes per score, one such matrix takes 32 MiB per head. A tiled attention kernel can avoid materializing the whole matrix at once. During generation, caching previously computed keys and values lets a new query attend to the prefix without projecting the prefix again. The cache itself grows with sequence length.

## Interview questions

### Why allow the diagonal?

In next-token training the label for position i is token i + 1. Seeing the input at i is legitimate. Training against the same unshifted token would let a model copy its input instead of predicting the next one.

### What if padding hides every key in a row?

The maximum becomes negative infinity. Subtracting it from itself is undefined. Exclude completely padded rows or define an explicit zero-output convention and test the selected kernel.

### Does one-token decoding always use the square mask above?

No. With a cached prefix, one new query may need to see every stored key. Align mask positions with absolute token indices. A naive single-row upper-left triangle could expose only the first key.

## Revision

Check shapes, scale dot products, mask future positions, normalize over keys and mix values. Confirm correctness by perturbing the future and by comparing a small explicit calculation against a library implementation.
