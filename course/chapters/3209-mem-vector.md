{"id": "mem-vector", "p": "ai", "g": "Agentic AI", "title": "Vector memory", "level": "Intermediate", "tags": ["Retrieve a relevant memory without crossing scope or version", "Memory"], "prerequisites": "Cosine similarity, vector indexes and access checks", "related": ["vec-semantic", "vec-filters", "mem-episodic"], "sources": {"Sentence Transformers · Semantic search": "https://www.sbert.net/examples/sentence_transformer/applications/semantic-search/README.html", "LangChain · Long-term memory": "https://docs.langchain.com/oss/python/langchain/long-term-memory", "Faiss · Getting started": "https://github.com/facebookresearch/faiss/wiki/Getting-started"}, "date": "2027-01-01", "module": "Memory"}

## Retrieve a relevant memory without crossing scope or version

A learner asks for the earlier example about waiting in line. The saved explanation is tagged “first in first out” and may contain none of the exact query words. A vector memory attaches a numerical representation to each eligible record so a related idea can be retrieved by similarity.

The vector is a search key. A useful memory record also needs the original text or a permitted reference, an owner, a stable ID, an embedding model version and any validity constraints. Losing that metadata makes it hard to explain why a result appeared or to remove it when the learner deletes the source.

## Compare compatible representations

Cosine similarity measures the angle between nonzero vectors. For unit vectors the dot product gives the same score. Normalization removes magnitude, which is appropriate when the encoder and retrieval objective use direction. Two different encoders can produce vectors with identical dimensions and incompatible meanings. Require the query and indexed memories to use the same model version and preprocessing convention.

Apply access and expiry filters before choosing the top results. If a global top-one search finds another learner's memory, discarding it afterward can leave no result even though a useful permitted record exists. An index with appropriate filtering or a separate authorized partition avoids that failure.

```dot
"Query vector" -> "Compatible model"
"Memory records" -> "Owner and expiry"
"Owner and expiry" -> "Compatible model"
"Compatible model" -> "Score eligible rows"
"Score eligible rows" -> "Threshold and rank"
"Threshold and rank" -> "Return source record"
```

## Worked example

Use hand-chosen two-dimensional vectors to isolate ranking behavior. An exact match belongs to another account, another exact match has expired and a third came from an old encoder. The best eligible vector is slightly less similar. Test a zero-vector query and a stricter acceptance threshold.

## Implementation

Save as `mem-vector.py` and run `python mem-vector.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass
from math import hypot, isfinite

@dataclass(frozen=True)
class Memory:
    key: str
    owner: str
    model: str
    until: int
    vector: tuple
    text: str

rows = [
    Memory("m1", "A", "v2", 20, (4, 3), "FIFO example"),
    Memory("m2", "B", "v2", 20, (1, 0), "Other account"),
    Memory("m3", "A", "v1", 20, (1, 0), "Old encoder"),
    Memory("m4", "A", "v2", 10, (1, 0), "Expired note"),
    Memory("m5", "A", "v2", 20, (0, 1), "Tree traversal")
]

def unit(vector):
    norm = hypot(*vector)
    if not isfinite(norm) or norm == 0:
        raise ValueError("unusable vector")
    return tuple(x / norm for x in vector)

def recall(owner, model, day, query, minimum, k):
    q = unit(query)
    eligible = []
    for row in rows:
        if row.owner != owner or row.model != model or day >= row.until:
            continue
        score = sum(a*b for a, b in zip(q, unit(row.vector), strict=True))
        if score >= minimum:
            eligible.append((score, row.key, row.text))
    eligible.sort(key=lambda item: (-item[0], item[1]))
    return eligible[:max(k, 0)]

print(recall("A", "v2", 10, (1, 0), 0.7, 2))
print(recall("A", "v2", 10, (1, 0), 0.9, 2))
assert recall("B", "v2", 10, (1, 0), 0.9, 1)[0][1] == "m2"
try:
    unit((0, 0))
except ValueError as error:
    print(error)
```

```text
[(0.8, 'm1', 'FIFO example')]
[]
unusable vector
```

## Reading the result

The vector (4, 3) has length five. Its normalized first coordinate is 0.8, which is the dot product with (1, 0). The unrelated tree example scores zero. The result survives a threshold of 0.7 and disappears at 0.9. A zero vector has no direction and cannot support this comparison.

These vectors are illustrative coordinates. A real embedding service must encode the text and query consistently. Evaluate thresholds on relevant and irrelevant questions from the intended domain. A similarity score is not a probability that a memory is accurate. The source may be outdated or contradicted by a newer preference.

## Manage updates and deletion

The exact scan takes work proportional to eligible rows times dimension plus sorting. A larger collection may use approximate search followed by exact reranking. Keep the authoritative source revision with the result, revalidate access before display and remove deleted vectors from indexes and caches. A model migration may require two indexes during the transition.

## Interview questions

### Why store text alongside a vector reference?

The vector supports ranking. A person needs readable evidence to inspect the match, and the application needs source identity for corrections or deletion.

### How can a recent correction outrank an old exact match?

Superseded facts should be excluded by revision policy before ranking. Recency can then help order remaining valid experiences.

### What if no eligible record exceeds the threshold?

Ask for clarification or continue without memory when that is safe. Returning the closest unrelated record can distort the next decision.

## Revision

Treat vectors as indexes into scoped evidence. Match encoder versions, filter before ranking and check whether the returned record still applies.
