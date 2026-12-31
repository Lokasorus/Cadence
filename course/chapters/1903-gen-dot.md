{"id": "gen-dot", "p": "ai", "g": "Generative AI", "title": "Dot product", "level": "Beginner", "tags": ["Trace a token match one coordinate at a time", "Mathematics"], "prerequisites": "Vector coordinates, sums and array shapes", "related": ["gen-matrices", "cosine", "attention"], "sources": {"NumPy · Dot product": "https://numpy.org/doc/stable/reference/generated/numpy.dot.html", "Dive into Deep Learning · Linear algebra": "https://d2l.ai/chapter_preliminaries/linear-algebra.html", "scikit-learn · Cosine similarity": "https://scikit-learn.org/stable/modules/generated/sklearn.metrics.pairwise.cosine_similarity.html"}, "date": "2027-01-01", "module": "Mathematics"}

## Trace a token match one coordinate at a time

A search system represents a question with three features. Candidate notes use the same features in the same order. The question gives one coordinate a negative weight because that feature suggests the wrong subject. A comparison should reward agreement on useful features, penalize opposing evidence and ignore features assigned zero weight. A dot product does exactly that for a linear scoring rule.

For real vectors of equal dimension, multiply matching coordinates and add the products. The output is one scalar even if the input vectors contain thousands of numbers. A positive contribution can come from two positive entries or two negative entries. A zero coordinate eliminates only that coordinate's contribution.

```math
q^\top k=\sum_{j=1}^{d}q_jk_j
=\lVert q\rVert_2\lVert k\rVert_2\cos\theta
```

The geometric expression applies to nonzero vectors. The Euclidean length is the square root of a vector's dot product with itself. The angle measures directional agreement. A raw dot product rewards both alignment and magnitude. A model may deliberately encode confidence or popularity in length, so normalizing changes the ranking objective.

## Interpret a matrix of candidate scores

Place one candidate per row of K. Multiplying K by one query vector gives one score per candidate. With several query rows Q, use Q times the transpose of K. Each output row compares one query to all keys. Attention performs a related operation within the model, usually scaling the result and applying a mask before turning scores into weights. Raw scores can be negative and do not need to sum to one.

```dot
"Query 2, -1, 0" -> "Products 6, -4, 0"
"Key 3, 4, 9" -> "Products 6, -4, 0"
"Products 6, -4, 0" -> "Sum equals 2"
```

## Worked example

For q = (2,-1,0) and k = (3,4,9) the result is six minus four plus zero, giving two. A second candidate (1,-1,0) scores three. A third candidate (4,2,0) scores six despite poorer angular alignment than the second. Normalizing both query and candidates changes the winner.

The second candidate's cosine is three divided by the square root of ten, about 0.949. The third candidate has length equal to the square root of twenty. Its cosine is six divided by ten, or 0.6. The large third component of the first candidate adds nothing to its raw match but does increase its length. This is why a magnitude penalty appears after normalization even on coordinates with zero query weight.

The program compares elementwise products, an explicit sum and matrix multiplication. It also checks how scaling a key changes its score and how to report a zero-vector case without silently dividing by zero.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Save as `gen-dot.py` and run `python gen-dot.py` with Python 3.11 or newer.

```python
import numpy as np

q = np.array([2., -1., 0.])
K = np.array([[3., 4., 9.], [1., -1., 0.], [4., 2., 0.]])
products = K * q
scores = K @ q
assert scores.shape == (3,)
np.testing.assert_allclose(products.sum(axis=1), scores)
np.testing.assert_allclose(scores, [2., 3., 6.])
print("products", products[0].tolist())
print("scores", scores.tolist())

def directional(keys, query):
    lengths = np.linalg.norm(keys, axis=1)
    scale = np.linalg.norm(query)
    if scale == 0 or (lengths == 0).any():
        raise ValueError("undefined direction")
    return (keys @ query) / (lengths * scale)

cosines = directional(K, q)
print("cosines", cosines.round(3).tolist())
print("winners", int(scores.argmax()), int(cosines.argmax()))
np.testing.assert_allclose(directional(2*K, q), cosines)
np.testing.assert_allclose((2*K) @ q, 2*scores)
try:
    directional(K, np.zeros(3))
except ValueError as error:
    print(error)
```

```text
products [6.0, -4.0, 0.0]
scores [2.0, 3.0, 6.0]
cosines [0.087, 0.949, 0.6]
winners 2 1
undefined direction
```

## Reading the result

The zero-based winners are two and one. Both calculations are correct for their respective objectives. If the desired item is the second candidate, directional scoring wins this one example. That observation alone is insufficient to choose a retrieval metric. Test raw and normalized scores against held-out relevance labels and inspect performance on short and long documents separately.

## Cost and implementation pitfalls

One dot product takes d multiplications and d minus one additions. Exact scoring of n candidates costs O(nd). A batch of b queries against n candidates produces bn scores. At b = 128 and n = 1,000,000, a dense float32 result needs 512 MB even before storing the candidates. Blockwise search can retain the best k results per block without building the entire matrix.

Check feature alignment and dtype. Matching lengths cannot detect a swapped vocabulary or a different embedding model. Low-precision accumulation can change close rankings. Keep a higher-precision baseline for tests, use stable tie-breaking and avoid storing private query embeddings in unrestricted monitoring data.

## Interview questions

### Does a zero dot product mean the two vectors are unrelated?

For nonzero real vectors it means perpendicular directions in this representation. The learned representation may omit relevant meaning, so orthogonality alone cannot decide semantic relevance.

### Why transpose the key matrix?

Keys are stored as rows. Transposing places each key along a column of the second operand so the shared feature dimension is summed and candidate identities remain separate.

### When can normalization reduce retrieval quality?

If the model was trained to encode useful information in vector magnitude, normalization discards that signal. Compare with the model's scoring convention and evaluate both options on representative labels.

## Revision

Multiply corresponding coordinates, sum to a scalar and inspect the contribution of vector length. Check axis order, metric choice and the cost of materializing all scores.
