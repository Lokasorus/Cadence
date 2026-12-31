{"id": "case-vectors", "p": "system", "g": "Case studies", "title": "Vector search", "level": "Advanced", "tags": ["Measure filtered nearest-neighbor recall before choosing an index", "Case studies"], "prerequisites": "Vector similarity, filtering and index partitions", "related": ["cosine", "case-rag", "case-search"], "sources": {"scikit-learn · Cosine similarity": "https://scikit-learn.org/stable/modules/generated/sklearn.metrics.pairwise.cosine_similarity.html", "pgvector · Similarity search for PostgreSQL": "https://github.com/pgvector/pgvector"}, "date": "2027-01-01"}

## Measure filtered nearest-neighbor recall before choosing an index

A recommendation service retrieves similar study notes within the current student's authorized collection. An unfiltered search quickly returns ten close neighbors. Nine belong to other collections. Filtering that list leaves one answer even though many eligible notes exist. A latency target measured only on unfiltered requests hides the main failure mode.

This hypothetical vector service uses an exact search baseline to evaluate a bounded candidate stage. The pgvector reference describes exact and approximate search options and filtering considerations. The program deliberately uses a tiny deterministic candidate budget to isolate the effect of filtering. It does not benchmark HNSW or a managed service.

```dot
"Query vector" -> "Global nearest two"
"Global nearest two" -> "Remove inaccessible rows"
"Remove inaccessible rows" -> "No eligible results"
```

## Treat model version and visibility as part of the query

`PUT /vectors/{id}` validates tenant, object version, embedding model, dimension and finite values. For cosine search normalize each nonzero vector. Store `vector(id,tenant,model,revision,embedding,deleted)` beside searchable metadata. A zero vector has no direction, so reject it or route to a defined alternative. Never mix embeddings from incompatible models merely because their lengths agree.

`POST /neighbors` resolves authorized partitions, normalizes the query using the same convention and retrieves candidate IDs. Exact normalized dot products give cosine similarity. Approximate indexes trade coverage for reduced work. A graph index explores a subset of connected neighbors. An inverted file index probes selected coarse partitions. Increasing the exploration budget usually raises latency and can improve recall.

Apply mandatory authorization inside the service and recheck returned metadata before hydration. A dense tenant partition may justify its own index. For very selective filters, an exact scan over eligible rows can beat broad graph exploration. With sharding, request local candidates and merge comparable scores with a deterministic tie-break. Tombstones must affect visibility immediately even when physical index rebuilding is asynchronous.

```dot
"Authorized filter" -> "Eligible partitions"
"Query embedding" -> "Bounded candidate search"
"Eligible partitions" -> "Bounded candidate search"
"Bounded candidate search" -> "Exact rerank"
"Exact rerank" -> "Top permitted IDs"
"Exact filtered baseline" -> "Recall comparison"
"Top permitted IDs" -> "Recall comparison"
```

## Worked example

For 20 million 768-dimensional float32 vectors, raw storage is 61.44 GB. A full scan at 100 requests/s would require reading roughly 6.14 TB/s absent reuse or compression. A candidate stage returning 200 vectors per request to a separate reranker would transfer 61.44 MB/s. Colocating reranking with the index can reduce that transfer.

The query points along the first coordinate. Two vectors from collection B are closest globally. Collection A still has two relevant results. Recall at two is the number of returned eligible ground-truth IDs divided by two here. The example compares post-filtering a small global list, expanding that list and prefiltering.

## Implementation

Install NumPy in a virtual environment with `python -m pip install numpy`. Save as `case-vectors.py` and run `python case-vectors.py` with Python 3.11 or newer.

```python
import numpy as np

def unit(rows):
    rows = np.asarray(rows, dtype=np.float64)
    norms = np.linalg.norm(rows, axis=1, keepdims=True)
    if not np.isfinite(rows).all() or np.any(norms == 0):
        raise ValueError("invalid vector")
    return rows / norms

vectors = unit([[1, 0], [1, 0.01], [1, 0.1], [1, 0.2], [0, 1]])
owners = np.array(["B", "B", "A", "A", "A"])
query = unit([[1, 0]])[0]
assert vectors.shape == (5, 2) and query.shape == (2,)

def rank(ids, limit):
    scores = vectors[ids] @ query
    return ids[np.lexsort((ids, -scores))[:limit]]

eligible = np.flatnonzero(owners == "A")
truth = rank(eligible, 2).tolist()
for budget in (2, 3, 4):
    candidates = rank(np.arange(len(vectors)), budget)
    found = candidates[owners[candidates] == "A"][:2].tolist()
    recall = len(set(found) & set(truth)) / len(truth)
    print(budget, found, recall)
assert truth == [2, 3]
print("filtered exact", truth)
try:
    unit([[0, 0]])
except ValueError:
    print("zero rejected")
```

```text
2 [] 0.0
3 [2] 0.5
4 [2, 3] 1.0
filtered exact [2, 3]
zero rejected
```

## Reading the result

With budget two, both candidates are discarded. Three recovers one ground-truth item and four recovers both. The trusted diagnostic fixture accesses all synthetic IDs internally. An external caller receives only permitted results. Computing n exact scores of dimension d takes O(nd) work and the demonstration sorts them in O(n log n). A bounded heap or partial selection reduces ranking work.

Evaluate recall and p95 latency across filter selectivity, tenants and index ages, including empty eligible sets. Monitor memory per vector, build duration and deletion lag. A lexical index may recover identifiers that embeddings miss. Combining both can improve relevance if evaluated against the intended queries.

## Interview questions

### Why rerank approximate candidates with exact similarity?

Reranking corrects score approximation among retrieved candidates. It cannot restore a relevant item that candidate generation omitted.

### When do dot product and cosine give the same ranking?

For a fixed nonzero query and equal positive document norms, the denominator is constant across documents. Unit normalization makes the numerical scores agree as well when the query is normalized.

### How would you compare two index configurations fairly?

Use the same authorized query set, corpus generation, model and hardware. Measure filtered recall against exact eligible neighbors and record latency distributions, memory and update cost under the same load.

## Revision

Establish an exact filtered baseline, keep embedding spaces compatible and measure recall after every eligibility check. Choose the index with the complete serving cost in view.
