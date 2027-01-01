{"id": "vec-ann", "p": "ai", "g": "Generative AI", "title": "Approximate neighbors", "level": "Intermediate", "tags": ["Measure the price of searching only part of an index", "Vector search"], "prerequisites": "Exact neighbors, recall and candidate generation", "related": ["vec-knn", "vec-metrics", "vec-semantic"], "sources": {"ANN-Benchmarks · Recall and throughput": "https://ann-benchmarks.com/", "Faiss · Index types": "https://github.com/facebookresearch/faiss/wiki/Faiss-indexes"}, "date": "2027-01-01", "module": "Vector search"}

## Measure the price of searching only part of an index

An exact search reads every eligible vector. At large scale the memory traffic alone can dominate query latency. Approximate nearest-neighbor search (ANN) limits work by choosing a promising subset, compressing stored representations or both. The search may miss a true nearest neighbor. The engineering decision is whether the saved time and memory justify the missed results for the actual application.

## Decompose the sources of error

A candidate generator can omit a relevant record. A compressed scorer can misorder records it did retrieve. Recomputing exact distances on the shortlist corrects ranking errors within that shortlist. It cannot bring back an omitted item. Track the overlap of the candidate set with exact neighbors before and after reranking.

```math
\operatorname{recall@k}=\frac{|A_k(q)\cap E_k(q)|}{|E_k(q)|}
```

Here E is the exact top set under the same metric, filters and tie policy. A is the approximate result. When fewer than k eligible rows exist, use the size of the actual exact set. Report empty-reference cases separately. This measures fidelity to an index search, not human relevance. Both searches could retrieve a semantically wrong passage.

```dot
"Query 9.9" -> "Choose nearby buckets"
"Choose nearby buckets" -> "Candidate IDs"
"Candidate IDs" -> "Exact rerank"
"Full collection" -> "Reference top two"
"Exact rerank" -> "Measure overlap"
"Reference top two" -> "Measure overlap"
```

## Worked example

Place numbers on a line and assign each to a bucket of width ten. A query of 9.9 falls in bucket zero, close to the boundary with bucket one. The true closest point can be across that boundary. Compare searching only the query bucket with adding its neighbors. Measure inspected points as a transparent proxy for work.

## Implementation

Save as `vec-ann.py` and run `python vec-ann.py` with Python 3.11 or newer.

```python
from collections import defaultdict
from math import floor

points = {1: 1., 2: 8., 3: 10.1, 4: 10.3, 5: 22., 6: 47.}
buckets = defaultdict(list)
for key, x in points.items():
    buckets[floor(x/10)].append(key)

def top(q, ids, k):
    return sorted(ids, key=lambda i: (abs(points[i]-q), i))[:k]

def evaluate(q, radius, k=2):
    center = floor(q/10)
    ids = [i for b in range(center-radius, center+radius+1)
           for i in buckets.get(b, [])]
    exact = top(q, points, k)
    if not exact:
        return [], len(ids), None
    result = top(q, ids, k)
    return result, len(ids), len(set(result) & set(exact))/len(exact)

for radius in [0, 1, 4]:
    print(radius, evaluate(9.9, radius))
assert evaluate(9.9, 0)[2] == 0
assert evaluate(9.9, 1) == ([3, 4], 4, 1.)
assert evaluate(35., 0)[0] == []
assert evaluate(9.9, 4)[0] == top(9.9, points, 2)
```

```text
0 ([2, 1], 2, 0.0)
1 ([3, 4], 4, 1.0)
4 ([3, 4], 6, 1.0)
```

## Reading the result

The first search scores two points and misses both reference neighbors. Expanding to three buckets scores four points and finds both. Covering the entire collection adds work with no quality improvement on this query. An empty query bucket is possible even when the collection is populated. Candidate count and recall need separate reporting.

This is a deliberately simple partitioning scheme. In high dimensions a uniform grid can require a huge number of cells, most empty. Learned coarse partitions and graph indexes address the search problem differently. Their tuning parameters still trade search effort against recall.

## Run a fair benchmark

Use queries excluded from index construction where appropriate. Include rare filters, near-boundary matches, duplicates and recently inserted records. Establish exact results first. Sweep a search budget, warm the index and measure recall, throughput, median and tail latency at controlled concurrency. Record build time, memory and update cost. Recheck application relevance before accepting a small numerical loss.

## Interview questions

### Can exact rescoring guarantee exact search?

Only if the candidate set contains every necessary winner. Rescoring a subset cannot detect a closer item outside that subset.

### Why measure recall at the application's k?

The nearest result might be correct while the next nine are poor. A downstream reranker or retrieval-augmented generator may rely on a larger pool than the first match.

### Does inspecting half the vectors guarantee half the latency?

Index traversal, random reads, filtering and queueing consume time too. Count comparisons for diagnosis and measure actual latency separately.

## Revision

Compare against a matched exact baseline, separate candidate omissions from ranking errors and sweep search effort using both recall and serving measurements.
