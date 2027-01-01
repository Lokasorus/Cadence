{"id": "vec-hybrid", "p": "ai", "g": "Generative AI", "title": "Hybrid search", "level": "Intermediate", "tags": ["Fuse lexical and semantic rankings without mixing score units", "Vector search"], "prerequisites": "Lexical retrieval, vector search and rankings", "related": ["vec-semantic", "vec-representation", "vec-knn"], "sources": {"Elasticsearch · Reciprocal rank fusion": "https://www.elastic.co/guide/en/elasticsearch/reference/current/rrf.html", "Weaviate · Hybrid search": "https://docs.weaviate.io/weaviate/search/hybrid", "Sentence Transformers · Semantic search": "https://www.sbert.net/examples/sentence_transformer/applications/semantic-search/README.html"}, "date": "2027-01-01", "module": "Vector search"}

## Fuse lexical and semantic rankings without mixing score units

A student searches for E42 reset password. The error code is an exact identifier. A dense encoder may recognize account recovery as a paraphrase of reset password, yet fail to distinguish E42 from E24. A lexical ranker can emphasize the rare code but miss synonyms. Hybrid retrieval runs complementary searches and combines their evidence.

## Choose a fusion rule

A weighted sum needs comparable scores or a calibrated transformation. A lexical score can depend on document length, term frequency and collection statistics. A cosine score comes from vector geometry. Adding those numbers with equal coefficients gives no assurance of equal influence.

Reciprocal rank fusion (RRF) uses positions. For each source list, the top document receives one divided by a constant c plus one. A document at rank r receives one divided by c plus r. Sum across the lists in which the document appears. Missing documents contribute zero. Start ranks at one and use a deterministic tie policy.

```math
\operatorname{RRF}(d)=\sum_{s:d\in L_s}\frac{1}{c+\operatorname{rank}_{L_s}(d)}
```

A small constant favors the first few positions. A large constant makes nearby ranks more similar and emphasizes appearing in multiple lists. Increasing the retrieval depth can change the result even when the top positions do not change. The fusion stage cannot recover documents absent from every input list.

```dot
"Query with code E42" -> "Lexical top 3"
"Query with code E42" -> "Semantic top 3"
"Lexical top 3" -> "Union by source ID"
"Semantic top 3" -> "Union by source ID"
"Union by source ID" -> "Add reciprocal ranks"
"Add reciprocal ranks" -> "Fused shortlist"
```

## Worked example

Let the lexical list favor the code reference and the dense list favor a general guide. A troubleshooting article appears second in both. Use a small constant of ten for transparent arithmetic. Its combined contribution is twice one twelfth. A document that appears only at rank one contributes one eleventh. Record the contributions by source for debugging.

## Implementation

Save as `vec-hybrid.py` and run `python vec-hybrid.py` with Python 3.11 or newer.

```python
from collections import defaultdict
from fractions import Fraction

def fuse(lists, c):
    if c < 0:
        raise ValueError("negative constant")
    scores = defaultdict(Fraction)
    trace = defaultdict(dict)
    for source, ranking in lists.items():
        for rank, doc in enumerate(dict.fromkeys(ranking), start=1):
            weight = Fraction(1, c + rank)
            scores[doc] += weight
            trace[doc][source] = rank
    order = sorted(scores, key=lambda doc: (-scores[doc], doc))
    return order, scores, trace

inputs = {"lexical": ["code", "fix", "log"],
          "semantic": ["guide", "fix", "account"]}
order, scores, trace = fuse(inputs, 10)
print(order)
print(str(scores["fix"]), trace["fix"])
assert order[0] == "fix" and scores["fix"] == Fraction(1, 6)
assert fuse({"a": ["x", "x", "y"]}, 10)[1]["y"] == Fraction(1, 12)
short = {s: ids[:1] for s, ids in inputs.items()}
print(fuse(short, 10)[0])
assert "fix" not in fuse(short, 10)[0]
```

```text
['fix', 'code', 'guide', 'account', 'log']
1/6 {'lexical': 2, 'semantic': 2}
['code', 'guide']
```

## Reading the result

The second-ranked article wins because both branches retrieve it. Restrict each branch to its first result and the article disappears. Stable ID order resolves the remaining ties. Within a branch, duplicate document IDs are removed before ranks are assigned. If two chunks from the same document should count separately, give them distinct passage identities and decide where to aggregate.

## Evaluate the retrieval pipeline

Run lexical-only, dense-only and fused search on the same labeled queries. Break results down by exact codes, paraphrases and mixed requests. Measure recall at the size of the candidate pool and relevance at the displayed depth. Compare latency and memory with the single-branch alternatives. Concurrent branches usually need a shared deadline and a policy for partial results.

Each branch must enforce the same eligibility restrictions. A document excluded from one branch can reappear through another if the populations differ. Apply identity and version rules before exposing merged content.

## Interview questions

### What information does RRF discard?

It keeps rank order but loses score gaps. A near tie and an overwhelming lexical match can produce the same rank. A calibrated score model may capture useful confidence differences.

### How expensive is the merge?

For R total list entries and U unique IDs, expected dictionary work is linear in R and full sorting costs order U log U. A bounded heap can select just the top results.

### When should an exact ID become a hard constraint?

If the user explicitly requests a record by its unique identifier and the match must be exact, resolve or filter by that identifier first. Use vector ranking for any remaining free-text intent.

## Revision

Fuse stable identities, record per-branch ranks and test candidate depth. Use the same eligibility rules on every search path.
