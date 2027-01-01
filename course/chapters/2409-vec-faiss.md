{"id": "vec-faiss", "p": "ai", "g": "Generative AI", "title": "FAISS", "level": "Intermediate", "tags": ["Build and reload a FAISS index with stable document IDs", "Vector search"], "prerequisites": "Vector metrics, exact search and stable record IDs", "related": ["vec-metrics", "vec-knn", "vec-hnsw", "vec-ivf"], "sources": {"Faiss · Getting started": "https://github.com/facebookresearch/faiss/wiki/Getting-started", "Faiss · Metric types and distances": "https://github.com/facebookresearch/faiss/wiki/MetricType-and-distances", "Faiss · Index types": "https://github.com/facebookresearch/faiss/wiki/Faiss-indexes"}, "date": "2027-01-01", "module": "Vector search"}

## Build and reload a FAISS index with stable document IDs

An embedding matrix might store a document in row three today and row zero after a rebuild. A search result that exposes only array offsets can then point to the wrong article. FAISS provides numerical indexes over dense vectors. The application still needs an explicit relationship between index labels, source documents and the encoder revision.

## Pick the right baseline

IndexFlatL2 scans full vectors and returns squared Euclidean distances. IndexFlatIP scans for large inner products. For cosine retrieval, normalize database and query rows first, and use an inner-product index. The flat indexes require no learned centroids. Other families such as IVF need a training step on representative vectors before insertion.

A plain flat index typically labels inserted rows by position. A wrapper such as IndexIDMap2 supports adding explicit 64-bit integer labels. Maintain a separate metadata store keyed by those labels. Enforce uniqueness before adding records and persist the metadata and numerical index under one generation identifier.

The common Python interface expects a matrix with one row per vector. Use contiguous float32 values for this example and a one-dimensional int64 array of IDs. Normalize a copy if the raw magnitudes are still needed because the normalization routine changes the supplied array in place.

```dot
"Embedding rows" -> "Normalize float32"
"Stable integer IDs" -> "IndexIDMap2"
"Normalize float32" -> "IndexIDMap2"
"IndexIDMap2" -> "Index snapshot"
"Index snapshot" -> "Reload and query"
"Reload and query" -> "Fetch document by ID"
```

## Worked example

Store three vectors under IDs 71, 14 and 92. The query (3,4) has the direction (0.6,0.8). A document at (6,8) should win with score one. The document on the positive vertical axis should score 0.8. Save and reload the index in a temporary directory, then compare labels and scores. Request one more result than there are documents.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Install the example dependency in a virtual environment with `python -m pip install faiss-cpu==1.16.1`.

Save as `vec-faiss.py` and run `python vec-faiss.py` with Python 3.11 or newer.

```python
# dependency faiss-cpu==1.16.1
import faiss
import numpy as np
from pathlib import Path
from tempfile import TemporaryDirectory

def prepare(rows):
    x = np.array(rows, dtype="float32", order="C", copy=True)
    if x.ndim != 2 or x.shape[1] != 2 or not np.isfinite(x).all():
        raise ValueError("invalid matrix")
    if (np.linalg.norm(x, axis=1) == 0).any():
        raise ValueError("zero vector")
    faiss.normalize_L2(x)
    return x

docs = {71: "horizontal", 14: "vertical", 92: "diagonal"}
ids = np.array(list(docs), dtype="int64")
rows = prepare([[1, 0], [0, 2], [6, 8]])
query = prepare([[3, 4]])
index = faiss.IndexIDMap2(faiss.IndexFlatIP(rows.shape[1]))
assert len(set(ids)) == len(rows)
index.add_with_ids(rows, ids)
scores, labels = index.search(query, 4)
with TemporaryDirectory() as folder:
    path = str(Path(folder) / "notes.faiss")
    faiss.write_index(index, path)
    loaded = faiss.read_index(path)
    again, keys = loaded.search(query, 4)
assert np.array_equal(keys, labels) and np.allclose(again, scores)
answers = [(docs[int(i)], round(float(s), 3))
           for i, s in zip(keys[0], again[0]) if i != -1]
print(answers)
print("stored", loaded.ntotal)
assert keys[0].tolist() == [92, 14, 71, -1]
```

```text
[('diagonal', 1.0), ('vertical', 0.8), ('horizontal', 0.6)]
stored 3
```

## Reading the result

The final label is minus one, a missing-result sentinel. Passing that value to ordinary Python list indexing could silently retrieve the final row. The code removes it before resolving labels. The diagonal label survives serialization because it was attached explicitly. The text dictionary remains separate and must be versioned alongside the snapshot.

## Change indexes without losing your reference

A flat float32 index needs about four bytes per component plus the ID mapping and implementation overhead. Retain a representative exact test set before moving to an approximate or compressed index. Measure recall and latency on the same queries and metric. A successful reload is a persistence check and says nothing about quality under a changed encoder.

Load only trusted index artifacts, keep their integrity and expected dimensions under application control, and publish new generations atomically. Where documents have access restrictions, select a suitable partition or supported filtering method before returning content. A numerical ID is not an authorization decision.

## Interview questions

### Why use a two-dimensional query matrix for one query?

The interface treats the first dimension as batch size. A shape of one by d preserves a consistent results shape of one by k for downstream code.

### Does normalization change the original embeddings?

The FAISS helper operates in place. Creating a separate array preserves the raw vectors for tasks that still need their magnitudes.

### What should accompany a snapshot?

Store the ID-to-document mapping, encoder revision, dimension, metric, normalization policy, index settings and tested retrieval examples. Validate them together before serving traffic.

## Revision

Start with an exact metric, attach stable IDs, normalize consistently and check a persistence round trip. Remove missing-result sentinels before looking up documents.
