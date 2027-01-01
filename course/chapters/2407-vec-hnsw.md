{"id": "vec-hnsw", "p": "ai", "g": "Generative AI", "title": "HNSW", "level": "Advanced", "tags": ["Navigate a hierarchy of neighbor graphs before exploring locally", "Vector search"], "prerequisites": "Approximate search, graphs and priority queues", "related": ["vec-ann", "vec-knn"], "sources": {"Malkov and Yashunin · Hierarchical navigable small world graphs": "https://arxiv.org/abs/1603.09320", "Faiss · Index types": "https://github.com/facebookresearch/faiss/wiki/Faiss-indexes", "Faiss · Metric types and distances": "https://github.com/facebookresearch/faiss/wiki/MetricType-and-distances"}, "date": "2027-01-01", "module": "Vector search"}

## Navigate a hierarchy of neighbor graphs before exploring locally

A nearest-neighbor graph connects nearby vectors. Starting at an arbitrary node, move to a neighbor closer to the query. A purely greedy walk can stop at a local minimum even when a better point exists behind a temporarily worse step. Hierarchical navigable small world graphs (HNSW) combine sparse upper layers for large moves with a broader search at the base.

## Construction and search use different budgets

Each inserted point receives a randomly sampled maximum layer. All points occur at layer zero. Progressively fewer reach higher layers. During insertion, search from the current entry point through the higher layers. At participating layers, examine candidate neighbors and link a selected subset. Diversity heuristics help preserve connections in several directions. Prune excess connections according to the implementation's degree limits.

At query time descend greedily through upper layers. At the base, keep a queue of candidates to explore, a visited set and a bounded collection of the best results found. Explore the nearest pending candidate, score unvisited neighbors and admit promising ones. A common stopping rule compares the best pending distance with the worst retained distance when the result set is full.

The parameter M controls connectivity and memory. The construction breadth efConstruction affects how much work is spent finding good insertion neighbors. The query breadth efSearch controls how many alternatives can remain competitive during exploration. It is generally sensible to make the latter at least k. Increasing it can improve recall without rebuilding the graph.

```dot
"Upper entry" -> "Greedy descent"
"Greedy descent" -> "Base candidate queue"
"Base candidate queue" -> "Visit neighbors"
"Visit neighbors" -> "Bounded best set"
"Bounded best set" -> "Top k"
"Visit neighbors" -> "Base candidate queue" [label="expand"]
```

## Worked example

Build an actual HNSW index over a 16 by 16 integer grid. Query close to (6,8). That point has insertion ID 6 times 16 plus 8, or 104. Its squared distance from (6.1,8.2) is 0.05. Compare three nearest results for several probes against exhaustive search under the same squared Euclidean metric.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Install the example dependency in a virtual environment with `python -m pip install faiss-cpu==1.16.1`.

Save as `vec-hnsw.py` and run `python vec-hnsw.py` with Python 3.11 or newer.

```python
# dependency faiss-cpu==1.16.1
import faiss
import numpy as np

faiss.omp_set_num_threads(1)
rows = np.array([(i, j) for i in range(16) for j in range(16)], dtype="float32")
queries = np.array([[6.1, 8.2], [.1, .3], [14.2, 12.1]], dtype="float32")
flat = faiss.IndexFlatL2(2)
flat.add(rows)
graph = faiss.IndexHNSWFlat(2, 8)
graph.hnsw.efConstruction = 48
graph.add(rows)
truth_d, truth_ids = flat.search(queries, 3)
print("nearest", int(truth_ids[0, 0]), round(float(truth_d[0, 0]), 3))
for breadth in (12, 64):
    graph.hnsw.efSearch = breadth
    d, ids = graph.search(queries, 3)
    hits = sum(len(set(a) & set(b)) for a, b in zip(ids, truth_ids))
    print("ef", breadth, "hits", hits, "of", truth_ids.size)
    actual = ((queries[:, None, :] - rows[ids])**2).sum(axis=2)
    assert (ids >= 0).all() and np.allclose(actual, d, atol=1e-5)
assert ids[0, 0] == 104 and hits == truth_ids.size
```

```text
nearest 104 0.05
ef 12 hits 9 of 9
ef 64 hits 9 of 9
```

## Reading the result

The graph finds the exact neighbors on these easy queries at both settings in the tested build. The second check recomputes distances directly from returned row IDs. Agreement on three probes does not make approximate search exact. Larger collections with dense clusters, duplicate points or unusual filters can behave differently.

The flat-storage variant retains full vector values alongside graph links. More connections can reduce the number of hops but require additional memory and neighbor checks. Construction order, library version and threading can affect the graph. The example fixes one thread and uses a small reproducible input. For a benchmark vary insertion order and report the distribution of results.

## Test a real deployment

Measure build duration and peak memory at several connectivity settings. At each one sweep query breadth, record recall against exact neighbors and measure tail latency. Re-evaluate after updates and filtering. Check deletion support and ID semantics in the selected implementation before promising online removal.

## Interview questions

### Why are upper layers sparse?

Fewer nodes create a coarser neighborhood structure that can move the search over long distances. Dense local exploration is deferred until the base layer.

### Does M equal the number of results?

M affects graph connectivity. The caller chooses k results independently. Query breadth affects how extensively the graph is explored to find them.

### Can increasing query breadth repair every poor graph?

Disconnected regions or weak construction can still limit reachability. Inspect graph quality, compare a rebuilt index and keep an exhaustive reference sample.

## Revision

Distinguish graph degree, construction breadth and search breadth. Confirm metric units and measure actual neighbor overlap at the target query budget.
