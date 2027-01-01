{"id": "vec-knn", "p": "ai", "g": "Generative AI", "title": "Nearest neighbors", "level": "Intermediate", "tags": ["Keep the exact best neighbors during a single scan", "Vector search"], "prerequisites": "Similarity metrics, heaps and stable identifiers", "related": ["vec-metrics", "vec-semantic"], "sources": {"Scikit-learn · Nearest neighbors": "https://scikit-learn.org/stable/modules/neighbors.html", "Faiss · Getting started": "https://github.com/facebookresearch/faiss/wiki/Getting-started"}, "date": "2027-01-01", "module": "Vector search"}

## Keep the exact best neighbors during a single scan

An index of a few thousand help articles may fit entirely in memory. Start with exact nearest-neighbor search. It inspects every eligible vector and returns the k best under a specified metric. This gives a reference answer for testing faster indexes and helps expose mistakes in preprocessing before approximation enters the picture.

For squared Euclidean distance, smaller values are better. Give every record a unique integer ID and prefer the smaller ID when distances tie. The pair (distance, ID) then defines a total order. When querying with an indexed item, decide explicitly whether its own ID is permitted. Two distinct records can have identical coordinates, so filtering out distance zero can remove valid results.

## Maintain a bounded heap

Keep at most k winners. To decide whether a new record belongs, compare it with the worst current winner. Python's heap places the smallest key at the root. Negate both distance and ID so that the largest distance and, in a tie, largest ID come first. Replace that root only when the new transformed key is greater.

After processing any prefix of the collection, the heap contains the best k records of that prefix or all records if fewer have arrived. A new record either loses to the worst winner, replaces it or fills an empty slot. This induction explains why discarding a losing record is safe even when later inputs are unknown.

```dot
"Candidate row" -> "Squared distance"
"Squared distance" -> "Heap has room"
"Squared distance" -> "Heap full"
"Heap has room" -> "Insert"
"Heap full" -> "Replace worst if better"
"Insert" -> "Sort final k"
"Replace worst if better" -> "Sort final k"
```

## Worked example

Search around the origin for two neighbors. Record nine is far away. Records seven and three both have distance one. A later record five also ties. The final two winners should be three and five independent of scan order. In a second test include a duplicate vector matching the query and exclude only its ID.

## Implementation

Save as `vec-knn.py` and run `python vec-knn.py` with Python 3.11 or newer.

```python
from heapq import heappush, heapreplace
from itertools import permutations
from math import isfinite

def nearest(rows, query, k, exclude=None):
    if k <= 0:
        return []
    heap = []
    for key, vector in rows:
        if key == exclude:
            continue
        d2 = sum((a-b)**2 for a, b in zip(query, vector, strict=True))
        if not isfinite(d2):
            raise ValueError("nonfinite distance")
        item = (-d2, -key)
        if len(heap) < k:
            heappush(heap, item)
        elif item > heap[0]:
            heapreplace(heap, item)
    return sorted((-d, -idx) for d, idx in heap)

rows = [(9, (4, 0)), (7, (0, 1)), (3, (-1, 0)), (5, (1, 0))]
q = (0, 0)
answer = nearest(rows, q, 2)
print(answer)
assert answer == [(1, 3), (1, 5)]
assert all(nearest(order, q, 2) == answer for order in permutations(rows))
same = [(0, q), (1, q)] + rows
print(nearest(same, q, 2, exclude=0))
assert nearest(same, q, 1, exclude=0) == [(0, 1)]
assert nearest([], q, 5) == [] and len(nearest(rows, q, 8)) == 4
```

```text
[(1, 3), (1, 5)]
[(0, 1), (1, 3)]
```

## Reading the result

The first result demonstrates the tie rule across all 24 permutations. The second keeps the zero-distance duplicate belonging to another record. The heap internal order is only partial. Sorting the final entries produces the promised order for a consumer. Strict coordinate pairing avoids silently computing a distance on only the shared prefix of different-width vectors.

## Choose a baseline implementation

For N records of width d, distance computation costs order Nd. Heap maintenance adds at most order N log k and storage is order k beyond the input. For small k and streaming rows this is attractive. A contiguous array with matrix operations and partial selection can be much faster than Python loops. Measure both on the same embeddings and hardware.

A nearest-neighbor classifier would aggregate labels of these results. A retrieval system returns the records themselves. Neither approach guarantees the nearest item is relevant when the collection lacks an answer. Use a calibrated threshold or an explicit empty response when appropriate.

## Interview questions

### Why not sort every distance?

Full sorting requires storing all N scores and ordering many unwanted records. A bounded heap retains only potential winners and can consume a stream.

### What changes for inner product?

Larger scores win. Keep the smallest winning score at the root and negate only the tie-breaking ID if smaller IDs should win. Adapt the final ordering too.

### Can a filter run after selecting k items?

Filtering afterward can leave too few results even when eligible neighbors exist farther down. Apply the eligibility rule before ranking in the exact reference implementation.

## Revision

Define eligibility and ties first. Compare each candidate to the worst retained winner, then sort only the surviving records.
