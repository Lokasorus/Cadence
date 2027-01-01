{"id": "vec-semantic", "p": "ai", "g": "Generative AI", "title": "Semantic search", "level": "Intermediate", "tags": ["Retrieve meaning and measure whether the right passage appears", "Vector search"], "prerequisites": "Text embeddings, dot products and relevance labels", "related": ["vec-model", "case-search", "cosine"], "sources": {"Sentence Transformers · Semantic search": "https://www.sbert.net/examples/sentence_transformer/applications/semantic-search/README.html", "Reimers and Gurevych · Sentence-BERT": "https://arxiv.org/abs/1908.10084", "Scikit-learn · Nearest neighbors": "https://scikit-learn.org/stable/modules/neighbors.html"}, "date": "2027-01-01", "module": "Vector search"}

## Retrieve meaning and measure whether the right passage appears

A student searches for where is my parcel. The relevant article is titled shipment tracking. A keyword search may miss the connection. Semantic search represents the query and the documents in a shared space so that different wording can still receive a strong match. The useful question is whether the result helps the user perform the task.

## Build the retrieval path

At indexing time choose a unit of retrieval, such as a help section. Keep its stable ID and source metadata. Encode the section under the document convention and normalize if cosine is the metric. At query time apply the corresponding query convention, restrict the eligible records and score candidates. Return the source text as well as the score so the reader can judge relevance.

An exact matrix scan is a strong starting point for a small collection. If D contains N normalized rows of width d, multiply it by a normalized query q. A larger dot product means a smaller angle. The top results are the largest scores. A score is a relative geometric measurement. It is not a calibrated probability that a document answers the question.

## Evaluate the order

For each query the first relevant rank r contributes one divided by r to reciprocal rank. A query with no relevant hit within the inspected cutoff contributes zero under the truncated definition. Averaging across queries gives mean reciprocal rank at that cutoff. Recall at k instead measures what fraction of all relevant documents appear in the first k. These metrics reward different behavior.

```dot
"Help sections" -> "Stored document rows"
"Search phrase" -> "Query vector"
"Stored document rows" -> "Cosine scan"
"Query vector" -> "Cosine scan"
"Cosine scan" -> "Ranked source IDs"
"Ranked source IDs" -> "Check judged relevance"
```

## Worked example

Create a transparent concept encoder with axes for delivery, payment and accounts. Map parcel and shipment to the same direction, plus a mixed help page covering delivery and payment. A query for a parcel should return the dedicated delivery article before the mixed one. For a question about receipt details, both pages mentioning payment are judged relevant.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Save as `vec-semantic.py` and run `python vec-semantic.py` with Python 3.11 or newer.

```python
import numpy as np

concepts = [{"parcel", "delivery", "shipment", "tracking"},
            {"payment", "receipt", "invoice"}, {"account", "password"}]
docs = {"D1": "shipment tracking", "D2": "invoice",
        "D3": "delivery payment", "D4": "account password"}

def encode(text):
    words = text.lower().split()
    x = np.array([sum(w in axis for w in words) for axis in concepts], float)
    return x / np.linalg.norm(x) if x.any() else x

index = np.stack([encode(text) for text in docs.values()])
def search(query, k):
    q = encode(query)
    if not q.any() or k <= 0:
        return []
    scores = index @ q
    pairs = [(key, float(s)) for key, s in zip(docs, scores) if s > 0]
    return [key for key, s in sorted(pairs, key=lambda p: (-p[1], p[0]))[:k]]

cases = [("where is my parcel", {"D1"}),
         ("receipt details", {"D2", "D3"}), ("login", {"D4"})]
for k in (1, 2):
    rr, recall = [], []
    for query, expected in cases:
        hits = search(query, k)
        rr.append(next((1/i for i, x in enumerate(hits, 1) if x in expected), 0))
        recall.append(len(expected.intersection(hits))/len(expected))
    print(k, round(sum(rr)/3, 3), round(sum(recall)/3, 3))
assert search("parcel", 2) == ["D1", "D3"]
assert search("login", 2) == []
```

```text
1 0.667 0.5
2 0.667 0.667
```

## Reading the result

The dedicated page has cosine one. The mixed page contributes one divided by the square root of two. At depth two the receipt query finds both relevant articles, raising average recall. Its first relevant hit was already first, so reciprocal rank does not improve. Login is missing from the hand-built dictionary. Returning an empty result exposes the gap instead of selecting an arbitrary article.

The dictionary stands in for a learned semantic encoder to make all scores reproducible. A real model can generalize beyond an explicit list while still confusing nearby topics. Test the failure cases that matter to the application, including exact part numbers, names and questions with negation.

## Estimate the work

A dense exact scan computes order Nd operations. This implementation sorts every matching item, which adds order N log N comparisons in the worst case. A bounded top-k heap reduces ranking work. Approximate indexes can reduce candidates further but should be compared to an exact baseline on the same inputs.

## Interview questions

### Why return an article with no shared query word?

Shared directions can express a relation between different phrases. In this example the synonym relation was provided explicitly. A learned encoder estimates such relations from training pairs.

### Can recall improve without a change in reciprocal rank?

Finding a second relevant passage improves coverage while leaving the first relevant rank unchanged. This matters when an answer requires several sources.

### How do you choose a score cutoff?

Use labeled queries including unanswerable ones. Sweep thresholds and inspect missed answers and irrelevant results. Recalibrate after model, normalization or domain changes.

## Revision

Build a compatible index and query path, keep source IDs and evaluate both first-hit rank and coverage. Treat an empty or unsupported query deliberately.
