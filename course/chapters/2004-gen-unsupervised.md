{"id": "gen-unsupervised", "p": "ai", "g": "Generative AI", "title": "Unsupervised learning", "level": "Intermediate", "tags": ["Discover groups without mistaking them for ground truth", "ML"], "prerequisites": "Means, Euclidean distances and matrix axes", "related": ["gen-matrices", "gen-statistics", "cosine"], "sources": {"scikit-learn · Clustering": "https://scikit-learn.org/stable/modules/clustering.html", "scikit-learn · Common pitfalls": "https://scikit-learn.org/stable/common_pitfalls.html", "Dive into Deep Learning · Linear algebra": "https://d2l.ai/chapter_preliminaries/linear-algebra.html"}, "date": "2027-01-01", "module": "ML"}

## Discover groups without mistaking them for ground truth

A student has hundreds of unlabeled practice sessions. Some are short with few mistakes, while others take longer and include repeated attempts. Can we organize those sessions into groups worth inspecting without an existing easy or difficult label? Unsupervised learning looks for structure in observations using an objective that does not require supplied class labels.

Possible objectives include clustering similar examples, reducing dimension and estimating density. They answer different questions. K-means partitions observations around k representative points called centroids. Each observation belongs to one nearest centroid under squared Euclidean distance. The objective sums squared distances from observations to their assigned centers.

```math
J=\sum_{i=1}^{n}\lVert x_i-\mu_{a_i}\rVert_2^2
```

## Alternate assignment and update

With fixed centers, choosing the nearest center minimizes each observation's contribution independently. With fixed assignments, the arithmetic mean minimizes the squared-distance sum for each nonempty cluster. Alternating these steps cannot increase the objective under exact arithmetic. It can converge to different local solutions depending on initial centers. A low objective alone cannot establish that the groups are meaningful categories.

Distance encodes assumptions. If one feature is measured in seconds and another is a count between zero and five, seconds may dominate. Convert or standardize features using a documented scaling rule. Standardization can also amplify noisy low-variance features. Inspect the consequences of the chosen metric. For normalized document embeddings, angular similarity may be more relevant than unscaled coordinate distance.

Cluster IDs have no inherent order. If one run swaps labels zero and one, the underlying partition can still be identical. Compare memberships or use a permutation-invariant metric when evaluating repeated runs.

```dot
"Unlabeled vectors" -> "Initial centers"
"Initial centers" -> "Assign nearest center"
"Assign nearest center" -> "Mean of each group"
"Mean of each group" -> "Check movement"
"Check movement" -> "Assign nearest center" [label="continue"]
"Check movement" -> "Inspect groups" [label="stable"]
```

## Worked example

Consider four already scaled feature pairs (0,0), (0,2), (8,8) and (8,10). Choose initial centers at the first and third points. The first two belong together and the last two form the other group. The initial cost is four plus four, or eight. Recomputing the means gives (0,1) and (8,9). Each observation is now one unit from its assigned center and total squared cost is four.

The program forms a distance matrix by broadcasting. An input with shape (4,2) becomes (4,1,2), while centers become (1,2,2). Their difference contains every point-to-center displacement. Squaring and summing on the last axis gives a (4,2) cost matrix. An empty group keeps its previous center.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Save as `gen-unsupervised.py` and run `python gen-unsupervised.py` with Python 3.11 or newer.

```python
import numpy as np

X = np.array([[0., 0.], [0., 2.], [8., 8.], [8., 10.]])
centers = X[[0, 2]].copy()
history = []
for step in range(20):
    distances = ((X[:, None, :] - centers[None, :, :])**2).sum(axis=2)
    assert distances.shape == (4, 2)
    labels = distances.argmin(axis=1)
    history.append(float(distances.min(axis=1).sum()))
    updated = centers.copy()
    for k in range(len(centers)):
        members = X[labels == k]
        if len(members):
            updated[k] = members.mean(axis=0)
    if np.allclose(centers, updated):
        break
    centers = updated
else:
    raise RuntimeError("iteration budget reached")

assert np.all(np.diff(history) <= 1e-9)
np.testing.assert_allclose(centers, [[0., 1.], [8., 9.]])
print("cost", history)
print("groups", labels.tolist())
print("centers", centers.tolist())
```

```text
cost [8.0, 4.0]
groups [0, 0, 1, 1]
centers [[0.0, 1.0], [8.0, 9.0]]
```

## Reading the result

The second assignment confirms the improved cost and no center moves again. The result describes distances under the supplied features. A label such as struggling student is an interpretation that these four points cannot justify. Examine representative examples, domain relevance, stability under resampling and possible effects on learners before using groups in an application.

Each iteration computes O(nkd) arithmetic for n observations, k centers and d dimensions. The explicit displacement tensor also needs O(nkd) memory. Process observations in blocks or use an optimized implementation for large corpora. Repeated starts increase cost but can uncover better partitions.

K-means favors roughly compact clusters and can be sensitive to outliers. A density-based method may represent irregular shapes or noise more naturally. Treat membership as sensitive when it reveals behavior. Avoid using unsupervised categories as automatic eligibility decisions.

## Interview questions

### Why does increasing k usually lower the best possible cost?

An extra center can duplicate an existing one or split a group to reduce distances. At one center per distinct sample, the training cost can reach zero without useful compression.

### How can you evaluate clusters without labeled answers?

Inspect stability, within-group compactness, separation and usefulness for a defined downstream task. A single internal score cannot establish real-world meaning.

### Why can two runs with the same k produce different results?

Different starting centers change early assignments and can lead to different local minima. Compare multiple initializations and retain the fitting configuration for reproducibility.

## Revision

Identify the structure sought, choose a meaningful distance, trace assignment and centroid updates and verify stability before interpreting a cluster.
