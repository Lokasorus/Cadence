{"id": "vec-ivf", "p": "ai", "g": "Generative AI", "title": "IVF", "level": "Advanced", "tags": ["Search selected inverted lists using a coarse quantizer", "Vector search"], "prerequisites": "Centroids, nearest neighbors and squared Euclidean distance", "related": ["vec-ann", "vec-metrics", "gen-unsupervised"], "sources": {"Faiss · Index types": "https://github.com/facebookresearch/faiss/wiki/Faiss-indexes", "Scikit-learn · Clustering": "https://scikit-learn.org/stable/modules/clustering.html"}, "date": "2027-01-01", "module": "Vector search"}

## Search selected inverted lists using a coarse quantizer

An exact index might scan ten million vectors to answer one question. An inverted file index (IVF) first assigns each vector to a region represented by a centroid. The query searches only a selected set of regions. Here an inverted list maps a centroid ID to the IDs of vectors assigned to it. The grouping comes from vector geometry rather than the presence of a word.

## Separate training, insertion and lookup

Train a coarse quantizer on a representative sample, often with k-means. Assign each training point to its nearest centroid and update each centroid to the mean of its assigned points. Repeat until the stopping rule is met. After training, assign database vectors to lists. New data can be assigned without recomputing every centroid, although changing distributions can eventually justify retraining.

At query time score the centroids and probe the nearest nprobe lists. An IVFFlat design keeps full vectors in each list and computes exact distances within the candidate set. A compressed variant introduces an additional source of approximation. Increasing nprobe reduces omissions for a fixed list assignment while increasing work.

```math
\operatorname{vectors\ scored}=\sum_{j\in P(q)}|L_j|,\qquad
\operatorname{balanced\ estimate}\approx N\frac{n_{\rm probe}}{n_{\rm list}}
```

The estimate assumes similarly sized lists. It omits the centroid search. A frequently selected oversized list can drive tail latency even if the average list size looks reasonable.

```dot
"Sample vectors" -> "Learn centroids"
"Learn centroids" -> "List near 0"
"Learn centroids" -> "List near 10"
"Query 4.9" -> "Rank centroids"
"Rank centroids" -> "Probe selected lists"
"Probe selected lists" -> "Exact shortlist ranking"
```

## Worked example

Use one-dimensional points at minus two, two, 5.1 and 14.9. Initial centers zero and ten already equal their assigned means. The query 4.9 lies closer to centroid zero, but its true nearest point 5.1 belongs to centroid ten. Compare one probe with both probes. Implement the coarse quantizer directly so the missed candidate is visible.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Save as `vec-ivf.py` and run `python vec-ivf.py` with Python 3.11 or newer.

```python
import numpy as np

X = np.array([[-2.], [2.], [5.1], [14.9]])
centers = np.array([[0.], [10.]])

def distances(a, b):
    return ((a[:, None, :] - b[None, :, :])**2).sum(axis=-1)

for _ in range(10):
    assigned = distances(X, centers).argmin(axis=1)
    updated = np.stack([X[assigned == i].mean(axis=0)
                        if np.any(assigned == i) else c
                        for i, c in enumerate(centers)])
    if np.allclose(updated, centers):
        break
    centers = updated

assigned = distances(X, centers).argmin(axis=1)
lists = [np.flatnonzero(assigned == i) for i in range(len(centers))]

def lookup(q, probes):
    if not 1 <= probes <= len(lists):
        raise ValueError("invalid probe count")
    order = np.argsort(distances(q, centers)[0], kind="stable")
    candidates = np.concatenate([lists[i] for i in order[:probes]])
    if not len(candidates):
        return None
    d = distances(q, X[candidates])[0]
    i = np.lexsort((candidates, d))[0]
    return int(candidates[i]), round(float(d[i]), 3), len(candidates)

query = np.array([[4.9]])
print([ids.tolist() for ids in lists])
print(lookup(query, 1), lookup(query, 2))
assert lookup(query, 1)[0] == 1
assert lookup(query, 2)[0] == distances(query, X)[0].argmin() == 2
```

```text
[[0, 1], [2, 3]]
(1, 8.41, 2) (2, 0.04, 4)
```

## Reading the result

The first list contains the points at minus two and two. The nearest within that list is two, giving squared distance 8.41. The second list adds 5.1, only 0.04 away in squared units. Scoring all lists with full vectors recovers the exact result, but pays centroid and list-management costs in addition to scanning all rows.

The example keeps an old centroid when its cluster receives no points. Real trainers can reseed empty clusters. The broadcast distance expression materializes pairwise differences, which is suitable for this small trace. Use blocked computations or a vector library on larger datasets.

## Decide when to rebuild

Monitor list-size percentiles, assignment distances and recall for recently added data. A new category may fall into one crowded region. Train replacement centroids on a fresh representative sample, reassign vectors in a separate index and compare results before switching readers. Changing the centroids alone leaves existing postings inconsistent.

## Interview questions

### What is the difference between nlist and nprobe?

The first determines how many partitions are built. The second controls how many of those partitions a query reads. The latter can often be tuned without rebuilding.

### Why can more lists make a query slower?

Ranking additional centroids costs work, and many small lists introduce overhead. The scan savings must exceed those costs at the required recall.

### Does increasing nprobe remove quantization error?

It addresses selection of coarse regions. If stored vectors are also compressed, approximate distances may still reorder candidates. Exact reranking requires the original vectors.

## Revision

Train representative centroids, assign vectors and probe selected lists. Measure imbalance and distinguish coarse omissions from errors in stored vector precision.
