{"id": "vec-rerank", "p": "ai", "g": "Generative AI", "title": "Reranking", "level": "Advanced", "tags": ["Spend more computation on a shortlist of plausible passages", "Vector search"], "prerequisites": "Candidate recall, lexical features and ranking metrics", "related": ["vec-hybrid", "vec-semantic", "vec-filters"], "sources": {"Sentence Transformers · Retrieve and re-rank": "https://www.sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html", "Reimers and Gurevych · Sentence-BERT": "https://arxiv.org/abs/1908.10084", "Elasticsearch · Reciprocal rank fusion": "https://www.elastic.co/guide/en/elasticsearch/reference/current/rrf.html"}, "date": "2027-01-01", "module": "Vector search"}

## Spend more computation on a shortlist of plausible passages

A student asks how to cancel a booking without losing the deposit. The retrieval stage returns a page on booking, another on cancellation and a third containing the exact refund exception. All three are similar to the query. The task is to promote the passage that actually resolves the condition.

A bi-encoder represents queries and passages independently. It can precompute document vectors and compare a new query against a large index. A cross-encoder processes each query-passage pair jointly. Attention can model interactions between terms in the question and terms in that specific passage. This generally costs a new forward pass per pair, though pairs can be batched. A two-stage system uses fast retrieval for coverage and a more expensive scorer for final ordering.

## Choose the candidate depth

Let the first stage return K passages and the final display contain k, with k no larger than K. A reranker that only permutes the candidates cannot display a relevant document omitted from the pool. Candidate recall therefore limits final recall for the same relevance set. Increasing K can improve that ceiling but costs more pair evaluations.

```math
\operatorname{Recall}_{\rm final}@k\leq\operatorname{Recall}_{\rm candidates}@K
```

For dense attention over a concatenated pair of length T, the pairwise score map grows quadratically in T per head. Long documents can also be truncated before the decisive exception. Preserve relevant passage boundaries and evaluate the actual model input lengths.

```dot
"First-stage retrieval" -> "K eligible passages"
"K eligible passages" -> "Pair query with each"
"Pair query with each" -> "Joint scores"
"Joint scores" -> "Sort and deduplicate"
"Sort and deduplicate" -> "Display k sources"
```

## Worked example

Use an explicit pair scorer to expose what a second stage can change. The query contains the terms cancel and deposit. Reward coverage of both words and the phrase deposit returned. Penalize a contradictory phrase. The hand-built rule is a teaching substitute for a learned cross-encoder. Run it with candidate depths one, two and three and observe when the correct passage becomes reachable.

## Implementation

Save as `vec-rerank.py` and run `python vec-rerank.py` with Python 3.11 or newer.

```python
import re

docs = {"A": "How to cancel a booking",
        "B": "Cancel late and deposit forfeited",
        "C": "Cancel early and get deposit returned"}
query = "cancel with deposit returned"
first = ["A", "B", "C"]

def terms(s):
    return set(re.findall(r"[a-z]+", s.lower()))

def score(q, passage):
    text = passage.lower()
    coverage = len(terms(q) & terms(text))
    wants_return = "returned" in terms(q)
    reward = 2 if wants_return and "deposit returned" in text else 0
    penalty = 3 if wants_return and "deposit forfeited" in text else 0
    return coverage + reward - penalty

def rerank(q, ids, depth):
    pool = list(dict.fromkeys(ids))[:depth]
    ranked = sorted(pool, key=lambda i: -score(q, docs[i]))
    return [(i, score(q, docs[i])) for i in ranked]

for depth in (1, 2, 3):
    result = rerank(query, first, depth)
    print(depth, result)
    assert {i for i, s in result} == set(first[:depth])
assert rerank(query, first, 3)[0][0] == "C"
assert rerank(query, first, 2)[0][0] != "C"
assert rerank(query, [], 3) == []
```

```text
1 [('A', 1)]
2 [('A', 1), ('B', -1)]
3 [('C', 5), ('A', 1), ('B', -1)]
```

## Reading the result

With only A and B available, the positive refund policy is absent. Candidate C scores three shared terms plus two for the matching phrase. Once it enters the pool it rises from third to first. For this single relevant item reciprocal rank improves from one third to one. The reranker still needs the reader to see the qualifier early. A quotation without that condition would misrepresent the policy.

The rule will fail on paraphrases and complex negation. A trained pairwise model can learn richer interactions but needs representative labeled comparisons. Its score may be a logit, not an absolute probability. Compare ranks and calibrated thresholds on a separate development set.

## Validate each stage

Measure eligible recall at K, reciprocal rank or graded ranking quality at the display cutoff, and end-to-end answer support. Batch pairs of similar lengths to reduce padding. If the reranker times out, preserve the authorized first-stage order or return an explicit partial result. Never let an auxiliary ranking service expand access to unavailable passages.

## Interview questions

### Why avoid scoring the entire corpus jointly with the query?

Passage-side work cannot generally be reused in a full cross-encoder. Evaluating every pair per request becomes expensive. A shortlist limits both compute and data transfer.

### Can reranking lower quality?

Yes. The scorer may be trained on another domain or miss a condition beyond its truncation boundary. Track regressions against the original order on the same query set.

### What makes a useful hard negative?

A passage that looks similar yet answers a subtly different question, such as cancellation after the refund deadline. Confirm that it really is irrelevant under the chosen rubric.

## Revision

Retrieve for coverage, rerank for order and keep access scope fixed. Compare the candidate ceiling, final ranking and cost on the same workload.
