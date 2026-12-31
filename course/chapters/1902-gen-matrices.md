{"id": "gen-matrices", "p": "ai", "g": "Generative AI", "title": "Vectors and matrices", "level": "Beginner", "tags": ["Track batch, token and feature axes through a projection", "Mathematics"], "prerequisites": "Coordinates, linear combinations and basic Python arrays", "related": ["gen-linear", "cosine"], "sources": {"Dive into Deep Learning · Linear algebra": "https://d2l.ai/chapter_preliminaries/linear-algebra.html", "NumPy · Matrix product": "https://numpy.org/doc/stable/reference/generated/numpy.matmul.html", "NumPy · Dot product": "https://numpy.org/doc/stable/reference/generated/numpy.dot.html"}, "date": "2027-01-01", "module": "Mathematics"}

## Track batch, token and feature axes through a projection

An embedding lookup produces a vector for every token. A notebook works for one sentence but fails as soon as a second sentence enters the batch. A quick reshape can make the program run while silently pairing the wrong token with the wrong features. The remedy is to label each axis before deciding which operation is valid.

A scalar has shape (). A one-dimensional array of three coordinates has shape (3,). A matrix has two axes, conventionally rows and columns. A tensor is a more general array that can carry additional axes such as batch, sequence position and feature. Shape names are part of the contract. Two axes of length four need not represent the same concept.

## Distinguish multiplication, transposition and reshaping

Let X hold B examples with T tokens and D features each. Store the learned projection W with D input rows and H output columns. The operation `X @ W` multiplies along the D axis for every batch and token position. A bias of shape (H,) is broadcast across the leading axes. Broadcasting applies a compatible smaller array repeatedly without requiring explicit copies for every token.

```math
Y_{b,t,h}=c_h+\sum_{j=1}^{D}X_{b,t,j}W_{j,h}
```

Elementwise multiplication scales matching coordinates. It does not sum over the input features. A transpose permutes axes and changes which coordinate is read at a given index. Reshaping changes the index grouping in the chosen traversal order. Reshaping a batch into one long list of tokens is safe when the following operation acts independently on each token. Mixing those positions in attention without preserving sentence boundaries would change what the model can see.

```dot
"Input B=2 T=2 D=3" -> "Project last axis"
"Weights D=3 H=2" -> "Project last axis"
"Project last axis" -> "Add bias H=2"
"Add bias H=2" -> "Output B=2 T=2 H=2"
```

## Worked example

Use the first token (1,2,3). The first column of W is (1,0,1), giving 1 + 0 + 3 = 4. The second column is (0,1,-1), giving 0 + 2 - 3 = -1. With bias (1,2) the result is (5,1). A second token (0,1,0) becomes (1,3). Both tokens share parameters and remain separate rows.

```math
(2,2,3)\ @\ (3,2)\ \longrightarrow\ (2,2,2)
```

Because several lengths coincide, a mistaken swap of batch and time can leave the shape unchanged. The verification therefore checks a selected value as well as dimensions. It compares the vectorized result to a nested loop and to a flattened implementation that restores both leading axes.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Save as `gen-matrices.py` and run `python gen-matrices.py` with Python 3.11 or newer.

```python
import numpy as np

X = np.array([[[1, 2, 3], [0, 1, 0]],
              [[2, 0, 1], [1, 1, 1]]], dtype=np.float32)
W = np.array([[1, 0], [0, 1], [1, -1]], dtype=np.float32)
bias = np.array([1, 2], dtype=np.float32)
B, T, D = X.shape
H = W.shape[1]
assert W.shape == (D, H) and bias.shape == (H,)
Y = X @ W + bias
manual = np.empty((B, T, H), dtype=X.dtype)
for batch in range(B):
    for token in range(T):
        for output in range(H):
            manual[batch, token, output] = bias[output] + sum(
                X[batch, token, j] * W[j, output] for j in range(D))

flat = (X.reshape(B*T, D) @ W + bias).reshape(B, T, H)
np.testing.assert_allclose(Y, manual)
np.testing.assert_allclose(Y, flat)
assert Y.shape == (2, 2, 2)
assert Y[0, 0].tolist() == [5., 1.]
print("first sentence", Y[0].tolist())
print("second sentence", Y[1].tolist())
wrong = X.swapaxes(0, 1) @ W + bias
print("same shape", wrong.shape == Y.shape, "same values", np.array_equal(wrong, Y))
```

```text
first sentence [[5.0, 1.0], [1.0, 3.0]]
second sentence [[4.0, 1.0], [3.0, 2.0]]
same shape True same values False
```

## Reading the result

The loop states which input feature contributes to which output coordinate. Flattening changes only how independent rows are grouped. The swapped version passes the same shape check but fails a value comparison because one sentence has received a position from another. A useful second test uses unequal B and T to force unintended swaps to become visible.

## Estimate the memory and compute cost

The dense product needs about BTDH multiply-adds and stores DH weights plus H bias values. With B = 8, T = 512 and H = 1,024 the output contains 4,194,304 elements, 16 MiB in float32. Training stores additional values for gradients and intermediate results. A transpose may return a view and later operations can allocate a contiguous copy. Check actual memory use before scaling up.

Some libraries store projection weights as output by input and transpose internally. Confirm the documented convention instead of changing axes until the program accepts them. Padding creates another trap. A zero input vector becomes the bias after projection, so masks still matter wherever padded positions could influence other tokens.

## Interview questions

### Why does a one-dimensional vector keep its shape after a NumPy transpose?

It has only one axis to permute. Insert an explicit row or column dimension when the operation requires two axes.

### When is it safe to merge batch and token axes?

A shared independent transformation such as a per-token projection gives the same result after restoring shape. Cross-token operations need their original boundaries and masks.

### How would you catch a silent axis bug in an inference service?

Use distinguishable sentinel inputs, compare batched results with independent single-example runs and vary axis lengths. Verify outputs are unchanged when unrelated examples enter the batch.

## Revision

Name every axis, contract only intended features and test values as well as shapes. A shared projection preserves leading positions while replacing the final feature dimension.
