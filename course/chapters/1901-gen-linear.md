{"id": "gen-linear", "p": "ai", "g": "Generative AI", "title": "Linear algebra", "level": "Beginner", "tags": ["Read a linear layer as a combination of directions", "Mathematics"], "prerequisites": "Addition, multiplication and coordinate pairs", "related": ["cosine", "attention"], "sources": {"Dive into Deep Learning · Linear algebra": "https://d2l.ai/chapter_preliminaries/linear-algebra.html", "NumPy · Matrix product": "https://numpy.org/doc/stable/reference/generated/numpy.matmul.html"}, "date": "2027-01-01", "module": "Mathematics"}

## Read a linear layer as a combination of directions

A small language model represents a token with two invented features. The first measures one kind of evidence for the next word, and the second measures another. We want three output scores. Instead of storing a lookup table for every possible pair of input values, we can describe what one unit of each feature contributes and combine those contributions for any input.

A scalar is one number. A vector is an ordered list of coordinates in a chosen basis. A basis is a set of independent directions that can generate every vector in the space. In two dimensions the standard basis consists of (1,0) and (0,1). The vector (2,3) is twice the first direction plus three times the second. Negative coefficients reverse direction. A linear combination allows both scaling and addition.

```math
x=2e_1+3e_2,\qquad T(x)=2T(e_1)+3T(e_2)
```

A transformation is linear when it respects both operations for every input and scalar. That gives a shortcut. Once we know where the basis directions go, we know the output for every input. A matrix using column vectors stores those output directions as columns. A three-by-two matrix maps two coordinates to three. The output can have three entries even though its attainable directions span at most a plane.

```dot
"Input 2, 3" -> "2 times first column"
"Input 2, 3" -> "3 times second column"
"2 times first column" -> "Add contributions"
"3 times second column" -> "Add contributions"
"Add contributions" -> "Five, one, six"
```

## Worked example

Let the first column be (1,2,0) and the second (1,-1,2). The first input contributes (2,4,0). The second contributes (3,-3,6). Adding coordinate by coordinate gives (5,1,6). Reading across the rows gives the same answer because each output is a weighted sum of the input coordinates.

```math
\begin{bmatrix}1&1\\2&-1\\0&2\end{bmatrix}
\begin{bmatrix}2\\3\end{bmatrix}
=\begin{bmatrix}5\\1\\6\end{bmatrix}
```

Now add a fixed bias (1,0,-2). The output becomes (6,1,4). A strictly linear map sends zero to zero, whereas this layer sends zero to its bias. Machine learning libraries commonly call such a layer linear even though the bias makes the transformation affine. These outputs are scores. They are not yet probabilities.

The program checks the column expansion, the defining linearity property for a concrete pair of inputs, and the effect of dependent columns. The last example deliberately loses a distinction between two inputs.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Save as `gen-linear.py` and run `python gen-linear.py` with Python 3.11 or newer.

```python
import numpy as np

W = np.array([[1., 1.], [2., -1.], [0., 2.]])
x = np.array([2., 3.])
y = np.array([1., -1.])
b = np.array([1., 0., -2.])
assert W.shape == (3, 2) and x.shape == (2,)
out = W @ x
columns = x[0] * W[:, 0] + x[1] * W[:, 1]
np.testing.assert_allclose(out, columns)
np.testing.assert_allclose(W @ (2*x - y), 2*(W @ x) - W @ y)
print("linear", out.tolist())
print("affine", (out + b).tolist())
np.testing.assert_allclose(W @ np.zeros(2) + b, b)

dependent = np.column_stack([W[:, 0], 2 * W[:, 0]])
print("ranks", int(np.linalg.matrix_rank(W)), int(np.linalg.matrix_rank(dependent)))
u, v = np.array([2., 0.]), np.array([0., 1.])
assert not np.array_equal(u, v)
np.testing.assert_allclose(dependent @ u, dependent @ v)
print("same output", (dependent @ u).tolist())
```

```text
linear [5.0, 1.0, 6.0]
affine [6.0, 1.0, 4.0]
ranks 2 1
same output [2.0, 4.0, 0.0]
```

## Reading the result

Rank counts independent output directions. The original columns are independent. The second matrix has twice the first column in its second position, giving rank one. Two units of feature one and one unit of feature two now produce exactly the same output. A later deterministic layer receiving only that output cannot tell which original input occurred. Compression can be useful when the removed distinction is irrelevant. Test that assumption on held-out examples.

## From one token to a language model

A hidden state with d coordinates can be projected to V vocabulary scores by a V-by-d weight matrix. One dense projection takes O(Vd) multiply-add work and Vd stored weights. For V = 32,000 and d = 512, that is 16,384,000 weights, about 65.5 MB in float32 before bias. Batching uses matrix kernels to share work efficiently across tokens. A projection is not an anonymization guarantee. Treat intermediate representations of private text as potentially sensitive.

Stacking linear maps without an intervening nonlinearity yields another linear map. To represent richer relationships, networks introduce nonlinear activations or operations such as input-dependent attention weights. Verify shapes and simple hand calculations before training. A successful numerical check of a few inputs complements the algebraic argument but cannot prove a general identity by itself.

## Interview questions

### Why does the first column equal the output for the first basis vector?

Multiplication scales that column by one and all other columns by zero. The sum leaves the first column unchanged.

### Can a map from two dimensions to three create three independent directions?

No. Every result is a combination of the two columns. The image has dimension at most two and can have smaller dimension when the columns are dependent.

### Why might reducing rank help a model despite losing information?

A smaller representation may discard noise and use fewer effective parameters. Compare validation quality and cost against a full-rank baseline because discarded information may also be predictive.

## Revision

Identify the basis, follow each column contribution and check the output shape. Rank limits retained distinctions. Bias shifts the origin and changes a linear map into an affine one.
