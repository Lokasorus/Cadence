{"id": "ai-semcache", "p": "ai", "g": "Generative AI", "title": "Semantic caching", "level": "Advanced", "tags": ["Reuse an answer only when its scope and meaning still match", "Production"], "prerequisites": "Semantic similarity, cache invalidation and access control", "related": ["vec-metrics", "rag-production", "llm-hallucinations"], "sources": {"Redis · LLM Cache": "https://redis.io/docs/latest/develop/ai/redisvl/api/cache/", "Sentence Transformers · Semantic search": "https://www.sbert.net/examples/sentence_transformer/applications/semantic-search/README.html"}, "date": "2027-01-01", "module": "Production"}

## Reuse an answer only when its scope and meaning still match

Two students ask what a FIFO queue does using different wording. Reusing a reviewed explanation can save generation time. Now consider can I submit before Friday and can I submit after Friday. The embedding vectors can be close because almost every word matches. The correct answers may be opposite. A semantic cache makes an application-level decision about whether two requests are interchangeable.

## Apply exact constraints before similarity

Restrict reuse to an approved task class. Include the authorized audience, source revision, answer policy, language and any relevant personalization state in a scope key. Exclude requests requiring current values or private context unless the system can account for those dependencies correctly. Check expiration and revocation independently of vector similarity.

Preserve exact slots for distinctions that must never be softened. Dates, numeric limits, product identifiers, negation and comparison direction can be such slots. Extracting those slots from arbitrary language is itself uncertain. When a field is unresolved, bypass the cache. An exact lookup on a reliable canonical intent may be preferable when the set of intents is small.

```math
\text{reuse}=\text{eligible}\land\text{fresh}\land\text{slots match}\land(\cos(q,k)\geq\tau)
```

A threshold limits the candidate set. It cannot establish semantic equivalence on its own. Estimate the probability of a wrong reuse on labeled pairs, including near-duplicates with opposite meanings.

```dot
"Request" -> "Task and scope"
"Task and scope" -> "Check version and TTL"
"Check version and TTL" -> "Match exact slots"
"Match exact slots" -> "Similarity threshold"
"Similarity threshold" -> "Cached answer or miss"
```

## Worked example

Use a synthetic normalized query representation. The cached record belongs to one course and policy revision. Its direction slot is before. Even an identical query vector must miss if the direction is after, the revision changes or the entry reaches its expiry. The slots here are supplied by a trusted form, avoiding uncertain free-text extraction.

## Implementation

Save as `ai-semcache.py` and run `python ai-semcache.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass
from math import hypot, isfinite

@dataclass(frozen=True)
class Entry:
    scope: tuple
    slot: tuple
    expires: int
    vector: tuple
    answer: str

scope = ("OS", "revision-4", "public-faq", "en")
slot = ("before", "Friday")
cache = [Entry(scope, slot, 120, (1., 0.), "Early uploads are allowed.")]

def lookup(scope, slot, vector, now, threshold=.98):
    if not slot or len(vector) != 2 or not 0 < hypot(*vector) < float("inf"):
        return None
    best, answer = -2., None
    for item in cache:
        if item.scope != scope or item.slot != slot or now >= item.expires:
            continue
        denom = hypot(*vector) * hypot(*item.vector)
        if not denom or not isfinite(denom):
            continue
        sim = sum(a*b for a,b in zip(vector, item.vector, strict=True)) / denom
        if sim >= threshold and sim > best:
            answer, best = item.answer, sim
    return answer

q = (1., .1)
print(lookup(scope, slot, q, 119))
print(lookup(scope, ("after", "Friday"), q, 119))
assert lookup(scope, slot, q, 120) is None
assert lookup(("DB", *scope[1:]), slot, q, 100) is None
assert lookup(("OS", "revision-5", *scope[2:]), slot, q, 100) is None
assert lookup(scope, slot, (0., 1.), 100) is None
```

```text
Early uploads are allowed.
None
```

## Reading the result

The cosine of the proposed query with the stored direction is about 0.995. The first case qualifies. The second fails before scoring because its direction differs. Expiration is exclusive, so time 120 is a miss. A new course or policy revision also bypasses the old answer even when the numerical vector is unchanged.

The sample uses a linear scan over a list and assumes one consistent answer per eligible intent. A larger service can partition entries by exact scope and use a vector index within each partition. Keep the eligible population small and resolve access before exposing candidate text. If near-equal candidates disagree, regenerate or ask for clarification.

## Measure value beyond hit rate

A false hit serves the wrong answer immediately. A false miss merely runs the normal generation path. Set thresholds with this asymmetry in mind. Compare avoided generation cost with embedding, lookup, maintenance and review costs. Re-evaluate after a change in the embedding model or distribution of user requests.

## Interview questions

### How does semantic caching differ from a decoder KV cache?

A semantic cache can return a complete earlier answer to a similar request. A KV cache stores intermediate attention projections for compatible token prefixes and continues model computation.

### Why include source revision if entries expire quickly?

A policy can change before the TTL ends. Revision matching invalidates the old answer as soon as the new policy becomes active.

### Can a perfect cosine score prove reuse is safe?

The encoder can map different requests to the same direction or omit critical context. Check explicit constraints, freshness and eligibility regardless of the numerical score.

## Revision

Gate by scope, version, freshness and exact meaning before similarity. Calibrate on hard negatives and track wrong answers alongside saved work.
