{"id": "rag-multi", "p": "ai", "g": "Generative AI", "title": "Multi-query", "level": "Intermediate", "tags": ["Run complementary searches and keep the evidence trace", "RAG"], "prerequisites": "Query transformation, ranked lists and retrieval budgets", "related": ["rag-transform", "vec-hybrid", "rag-retrieval"], "sources": {"Rackauckas · RAG-Fusion": "https://arxiv.org/abs/2402.03367", "Elasticsearch · Reciprocal rank fusion": "https://www.elastic.co/guide/en/elasticsearch/reference/current/rrf.html"}, "date": "2027-01-01", "module": "RAG"}

## Run complementary searches and keep the evidence trace

A question asks what to submit after missing a lab and who must approve it. One passage discusses absence forms, another describes faculty sign-off. A single dense query can concentrate on the first half. Multi-query retrieval issues several targeted searches and combines the candidate sets before constructing an answer.

## Distinguish paraphrases from subquestions

Paraphrases express the same information need in different terms, such as missed lab and practical absence. They can recover passages whose vocabulary differs from the question. Subquestions target separate requirements, such as which form and whose signature. For subquestions, the final answer should track which requirements were resolved. Several paraphrases finding the same form do not establish the missing authority.

Keep the original request as one search. Generate a bounded number of additional variants, remove duplicates and preserve mandatory scope and identifiers in every branch. Each branch should use the same corpus snapshot. Combining branches from different revisions can create a false contradiction.

## Merge by source identity

Store each hit's stable passage ID, branch and rank. A union improves coverage but can overfill the prompt. A rank-based merger can reward passages found by several branches. Apply a coverage or diversity constraint afterward if distinct subquestions matter. Repeated retrieval of the same source is not multiple independent confirmations.

```dot
"Original request" -> "General search"
"Original request" -> "Form search"
"Original request" -> "Approver search"
"General search" -> "Merge passage IDs"
"Form search" -> "Merge passage IDs"
"Approver search" -> "Merge passage IDs"
"Merge passage IDs" -> "Check both needs"
```

## Worked example

Use a tiny lexical retriever so the effect of query wording is visible. Every branch returns only its best positive match. The general question retrieves the absence form. A targeted sign-off query reaches the approver. Keep the origin of both hits through deduplication. Include a repeated query with different capitalization to verify that it costs no extra search.

## Implementation

Save as `rag-multi.py` and run `python rag-multi.py` with Python 3.11 or newer.

```python
import re
from collections import defaultdict

docs = {"F": "missed lab absence form",
        "A": "practical sign off faculty approver",
        "D": "lab dates timetable"}

def words(s):
    return re.findall(r"[a-z]+", s.casefold())

def retrieve(q):
    tokens = set(words(q))
    scores = {i: len(tokens & set(words(t))) for i, t in docs.items()}
    best = min(scores, key=lambda i: (-scores[i], i))
    return [best] if scores[best] else []

def collect(variants, cap):
    seen, origins = set(), defaultdict(list)
    for name, text in variants:
        key = tuple(words(text))
        if not key or key in seen:
            continue
        if len(seen) >= cap:
            break
        seen.add(key)
        for rank, doc in enumerate(retrieve(text), 1):
            origins[doc].append((name, rank))
    return dict(origins), len(seen)

variants = [("original", "missed lab form and approval"),
            ("form", "absence form"), ("copy", "ABSENCE FORM"),
            ("approval", "practical sign off")]
single, _ = collect(variants, 1)
combined, calls = collect(variants, 3)
print(single)
print(combined, calls)
assert set(single) == {"F"} and set(combined) == {"F", "A"}
assert calls == 3 and len(combined["F"]) == 2
assert collect(variants, 0) == ({}, 0)
```

```text
{'F': [('original', 1)]}
{'F': [('original', 1), ('form', 1)], 'A': [('approval', 1)]} 3
```

## Reading the result

The original question and the form variant both reach F. Only one copy of the passage needs to enter the evidence set. The last branch adds A. The total number of unique searches is three. If the cap is reduced to two, approval evidence disappears. Branch ordering therefore matters when the budget is tight.

The lexical rule has no stemming. Approval does not match approver. In practice an embedding model can reduce some wording gaps but can also favor broad topical matches. Measure which variants add unique relevant evidence and remove variants that only add cost or distractors.

## Bound fan-out

For b branches retrieving k items each, at most bk results arrive before deduplication. Running branches concurrently can reduce wall time, while backend work and request budgets still grow with b. Apply a shared deadline. A branch that fails needs a distinct status from a successful empty search. If an essential branch is missing, state which part remains unresolved.

## Interview questions

### Why keep the original query?

A rewrite can remove a rare identifier or shift the intent. The original provides a baseline and sometimes the only precise match.

### Can one highly ranked document satisfy all subquestions?

Only if it actually contains evidence for each requested part. Track support by requirement rather than counting how many branches retrieved the passage.

### How would you assess branch value?

Compare the full system with each branch removed on the same cases. Measure changes in unique supporting passages, answer completeness, latency and cost.

## Revision

Use complementary queries under one scope, deduplicate by passage identity and preserve branch provenance. Limit fan-out and explicitly track unresolved needs.
