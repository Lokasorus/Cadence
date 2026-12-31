{"id":"cosine","p":"ai","g":"Generative AI","title":"Cosine similarity","level":"Beginner","tags":["embeddings","retrieval","vector search","dot product"],"prerequisites":"Coordinates, multiplication and square roots","related":["attention","parallel-tools"],"sources":{"scikit-learn · Cosine similarity":"https://scikit-learn.org/stable/modules/generated/sklearn.metrics.pairwise.cosine_similarity.html","LangChain · Retrieval":"https://docs.langchain.com/oss/python/langchain/retrieval"},"date":"2026-12-31"}

## Why longer passages can dominate

Suppose a search box accepts “cache eviction”. One short chapter uses each word once. A longer chapter repeats “cache” twelve times but never discusses eviction. A score that simply multiplies matching counts gives the long chapter twelve points and the short one two. Repetition has overwhelmed the second part of the question.

Represent a passage by a vector. In this example coordinate one counts cache, coordinate two counts eviction and coordinate three counts network. A query has the same three coordinates. The **dot product** multiplies corresponding entries and adds the results. It rewards both alignment and magnitude. To compare directions alone, divide each vector by its length first.

## The geometry

```math
\cos(q,x)=\frac{\sum_i q_i x_i}{\sqrt{\sum_i q_i^2}\sqrt{\sum_i x_i^2}}
```

This is the cosine of the angle between nonzero vectors. Aligned vectors score 1, perpendicular vectors score 0 and opposite vectors score −1. Ordinary term counts cannot be negative, so the last case requires a representation such as a signed embedding. A score of 0.8 is a geometric measurement. It gives no calibrated probability that the document answers the query.

Multiplying a passage vector by a positive constant multiplies the numerator and denominator by that same constant. The ratio stays fixed. This is useful for topical matching. It can also remove information if the model was trained to encode relevance partly through vector length.

## Worked example

For the query (1, 1, 0), the length is √2. Passage A has the same coordinates. Passage B has length 12. Passage C has a network count of two, which increases the denominator while contributing nothing to the numerator.

|Passage|Vector|Dot product|Cosine|
|---|---|---:|---:|
|A|(1,1,0)|2|1.000|
|B|(12,0,0)|12|0.707|
|C|(1,1,2)|2|0.577|

Passage A moves from a tie for second to first. B still outranks C even though C contains both query terms. This counterexample matters. Normalization helps with repetition but cannot define relevance on its own.

```dot
"Authorized passages" -> "Encode and normalize" -> "Stored unit vectors"
"Query" -> "Same encoder and normalization"
{"Stored unit vectors" "Same encoder and normalization"} -> "Dot products" -> "Ranked evidence"
```

## Implementation

Save as `retrieve.py` and run `python retrieve.py`. The standard library is enough. A tiny fixed vocabulary keeps the features inspectable. The scoring loop also works with precomputed dense embeddings of equal dimension, provided query and document vectors share a compatible embedding space.

```python
from collections import Counter
from math import hypot
import re

vocabulary = ("cache", "eviction", "network")

def encode(text):
    counts = Counter(re.findall(r"[a-z]+", text.lower()))
    raw = [counts[term] for term in vocabulary]
    length = hypot(*raw)
    if length == 0:
        return None
    return tuple(v / length for v in raw)

def build(rows):
    result = []
    for name, text in rows:
        vector = encode(text)
        if vector is not None:
            result.append((name, vector))
    return result

def search(index, query, k):
    q = encode(query)
    if q is None or k <= 0:
        return []
    scores = [(name, sum(a*b for a,b in zip(q,v)))
              for name,v in index]
    return sorted(scores, key=lambda pair: (-pair[1],pair[0]))[:k]

index = build([("A","cache eviction"), ("B","cache "*12),
               ("C","cache eviction network network"), ("D","unrelated")])
hits = search(index, "cache eviction", 3)
assert [name for name,_ in hits] == ["A","B","C"]
assert search(index,"unseen vocabulary",1) == []
assert search(index,"cache",0) == []
assert search(index,"cache eviction "*2,1)[0][0] == "A"
for name, score in hits:
    print(name, f"{score:.3f}")
```

```text
A 1.000
B 0.707
C 0.577
```

## Handling missing evidence

The zero vector has no direction. Returning no matches for an all-unknown query avoids dividing by zero and avoids presenting an arbitrary passage as relevant. Production systems might fall back to a lexical index or ask for clarification. They should distinguish this outcome from a normal query with low similarity.

The code normalizes documents once during indexing. At query time the score for each candidate is a dot product. Sorting by descending score and then by stable document ID makes equal results reproducible. For N vectors of dimension d, exact scoring costs O(Nd), full sorting O(N log N) and vector storage O(Nd). A heap of k results reduces ranking to O(N log k) for k greater than one. Approximate indexes can avoid scoring every vector at the cost of potentially missing a true neighbor.

## From search to grounded generation

For a retrieval-augmented assistant, keep document IDs, versions and passage offsets alongside each vector. Apply access filters before exposing candidates to the generator. A model can quote text even when the final interface hides its citation. Rebuild or version the index when changing embedding models. Equal vector dimensions do not imply compatible coordinates.

Evaluate the retriever independently with queries paired with known relevant passages. If a question has four relevant passages and the first three results include two of them, precision at three is 2/3 and recall at three is 2/4. A fluent answer can conceal missing evidence, so inspect retrieval failures before changing the prompt.

## Interview questions

### Why can a dot product replace cosine after normalization?

Both lengths are one, so the denominator is one. This lets a matrix of normalized document rows score a batch of queries using matrix multiplication.

### When does Euclidean distance give the same order?

For unit vectors the squared distance equals two minus twice the dot product. Smaller distance then means larger cosine. The equivalence can fail if stored vectors have unequal norms.

### Can this implementation find synonyms?

Only if they share vocabulary features. A query about removing entries has zero overlap with cache eviction in this toy vocabulary. A trained encoder may place those ideas closer together. Test that assumption with domain-specific examples.

## Revision

Cosine scores direction. Normalize once, handle zero vectors explicitly and maintain one compatible coordinate space. Check both the numerical ranking and the relevance of the retrieved text.
