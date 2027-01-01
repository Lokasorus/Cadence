{"id": "vec-metrics", "p": "ai", "g": "Generative AI", "title": "Similarity metrics", "level": "Intermediate", "tags": ["Predict how a scoring rule changes the nearest result", "Vector search"], "prerequisites": "Dot products, lengths and normalization", "related": ["cosine", "vec-representation", "gen-dot"], "sources": {"Faiss · Metric types and distances": "https://github.com/facebookresearch/faiss/wiki/MetricType-and-distances", "Scikit-learn · Pairwise metrics and distances": "https://scikit-learn.org/stable/modules/metrics.html"}, "date": "2027-01-01", "module": "Vector search"}

## Predict how a scoring rule changes the nearest result

Two articles both address the same concept. One has a unit embedding pointing exactly along the query. The other has a slightly different direction and a much larger norm. A dot product may favor the longer vector, cosine may favor the angular match and Euclidean distance may favor a third point near the query's actual coordinates. The metric is part of the retrieval model.

## Derive the ranking relationship

The inner product rewards alignment multiplied by both vector lengths. Cosine divides out those lengths for nonzero vectors. Euclidean distance measures the length of the difference. Squaring it preserves distance order because distances are nonnegative and avoids a square root during ranking.

```math
\|q-x\|_2^2=\|q\|_2^2+\|x\|_2^2-2q^\top x
```

If the query and all stored rows have unit length, the right side becomes two minus twice the cosine. Maximizing cosine, maximizing dot product and minimizing squared Euclidean distance then give identical rankings up to ties and numerical precision. On raw vectors that equivalence need not hold. For a fixed nonzero query, normalizing all database vectors is already sufficient to align the dot ranking with cosine. Normalizing the query too makes the actual dot scores equal cosine.

```dot
"Raw vectors" -> "Maximum inner product"
"Raw vectors" -> "Minimum squared L2"
"Raw vectors" -> "Normalize rows"
"Normalize rows" -> "Cosine via dot"
"Cosine via dot" -> "Unit squared L2"
```

## Worked example

Let the query be (2,0). A at (1,0) points in exactly the same direction. B at (5,3) is long and has the largest first coordinate. C at (2,0.2) lies just 0.2 away. First predict three winners, then normalize and compare complete sorted lists. Include a zero-vector guard rather than inventing a direction for it.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Save as `vec-metrics.py` and run `python vec-metrics.py` with Python 3.11 or newer.

```python
import numpy as np

q = np.array([2., 0.])
X = np.array([[1., 0.], [5., 3.], [2., .2]])
names = np.array(["A", "B", "C"])

def unit(x):
    length = np.linalg.norm(x, axis=-1, keepdims=True)
    if not np.isfinite(length).all() or np.any(length == 0):
        raise ValueError("invalid norm")
    return x / length

dot = X @ q
cos = unit(X) @ unit(q)
sq = np.sum((X-q)**2, axis=1)
for score, sign in [(dot, -1), (cos, -1), (sq, 1)]:
    order = np.argsort(sign*score, kind="stable")
    print(names[order].tolist(), score.round(4).tolist())

normalized = np.sum((unit(X)-unit(q))**2, axis=1)
assert np.allclose(normalized, 2 - 2*cos)
assert np.array_equal(np.argsort(normalized), np.argsort(-cos))
assert [dot.argmax(), cos.argmax(), sq.argmin()] == [1, 0, 2]
try:
    unit(np.zeros(2))
except ValueError as err:
    print(err)
```

```text
['B', 'C', 'A'] [2.0, 10.0, 4.0]
['A', 'C', 'B'] [1.0, 0.8575, 0.995]
['C', 'A', 'B'] [1.0, 18.0, 0.04]
invalid norm
```

## Reading the result

The printed names are in retrieval order while each score list remains in original A, B, C order. B wins inner product with ten. A wins cosine with one. C wins squared distance with 0.04. Normalization removes the magnitude advantage and makes the normalized distance and cosine rankings coincide.

## Translate thresholds

For unit vectors, a minimum cosine of 0.8 corresponds to squared Euclidean distance at most 0.4 and ordinary Euclidean distance at most the square root of 0.4. A service returning cosine distance defined as one minus cosine would require a maximum of 0.2. A threshold copied without checking score definitions can discard valid results.

Check whether the embedding training objective uses normalized rows or raw inner products. A model can encode information in length. Normalizing a raw-dot model without testing can lose that signal. Count invalid vectors at ingestion and recheck after quantization.

## Interview questions

### Why can a squared distance API skip square roots?

The square root is strictly increasing on nonnegative values. Selecting the smallest squared distances yields the same neighbors while saving work. Convert units for user-facing distances.

### Can cosine be negative?

Yes. Opposing directions yield negative dot products after normalization. How common those scores are depends on the learned representation. Negative scores do not have a universal linguistic meaning.

### Why specify tie handling?

Identical or quantized vectors can share scores near the cutoff. A deterministic secondary order such as document ID makes evaluation reproducible and reduces pagination surprises.

## Revision

Decide whether length carries meaning, specify whether higher or lower wins and translate thresholds only under the correct normalization assumptions.
