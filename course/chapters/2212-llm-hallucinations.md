{"id": "llm-hallucinations", "p": "ai", "g": "Generative AI", "title": "Hallucinations", "level": "Intermediate", "tags": ["Check individual claims against a specified source", "LLMs"], "prerequisites": "Evaluation splits, retrieval and basic precision", "related": ["gen-nlp", "case-rag", "llm-window"], "sources": {"Lin et al. · TruthfulQA": "https://arxiv.org/abs/2109.07958", "Liu et al. · Lost in the Middle": "https://arxiv.org/abs/2307.03172"}, "date": "2027-01-01", "module": "LLMs"}

## Check individual claims against a specified source

A study assistant says a room opens at nine and seats fifty. Its source says the room opens at nine and holds forty. The answer is fluent, has a citation and contains a correct fact. It also contains a concrete error. Grading only whether a citation exists misses the distinction.

Define the evaluation contract before using the word hallucination. A statement can contradict the selected reference, lack support in the supplied evidence, or conflict with an independent authoritative source. An unsupported claim might be true elsewhere. Conversely an answer can quote an outdated source faithfully and still mislead someone who needs today's rule. Groundedness and factual correctness need separate checks.

## Locate the failure

Inspect the reference snapshot, retrieval results, final serialized context and output. Missing evidence can originate in ingestion, retrieval ranking or truncation. If the correct fact reached the model but the answer ignored it, examine the generation step and conflicts in the prompt. If a cited passage is unrelated, detect the attribution error independently of the claim itself.

A useful evaluation decomposes an answer into atomic claims, each with a subject, a property, a value and any necessary time or unit qualifiers. Check whether a cited passage supports that exact combination. Count contradictions and missing evidence separately. Also measure answer coverage so a system that refuses every question cannot pass by making no unsupported claims.

```dot
"Generated claims" -> "Check reference scope"
"Check reference scope" -> "No matching evidence"
"Check reference scope" -> "Compare value"
"Compare value" -> "Supported"
"Compare value" -> "Contradicted"
```

## Worked example

Use a frozen fictional room directory. One field is correct, one conflicts, one is absent and one has a matching value attached to the wrong citation. A deterministic verifier can handle this restricted schema without another model. Keep source identity and property together so an answer about one room cannot borrow a fact from another.

## Implementation

Save as `llm-hallucinations.py` and run `python llm-hallucinations.py` with Python 3.11 or newer.

```python
from collections import Counter

sources = {
    "S1": {"room": "Oak", "opens": "09:00", "seats": 40},
    "S2": {"room": "Elm", "opens": "10:00", "seats": 50}}
claims = [
    ("Oak", "opens", "09:00", "S1"),
    ("Oak", "seats", 50, "S1"),
    ("Oak", "projector", True, "S1"),
    ("Elm", "seats", 50, "S1")]

def verify(room, key, value, citation):
    source = sources.get(citation)
    if source is None or source["room"] != room:
        return "wrong citation"
    if key not in source:
        return "unknown"
    fact = source[key]
    if type(fact) is not type(value):
        return "review type"
    return "supported" if fact == value else "contradicted"

def audit(items):
    results = Counter(verify(*claim) for claim in items)
    rate = results["supported"] / len(items) if items else None
    return dict(results), rate

print(audit(claims))
print(audit([]))
assert verify("Elm", "seats", 50, "S2") == "supported"
assert verify("Oak", "opens", "09:00", "missing") == "wrong citation"
assert audit(claims)[1] == .25 and audit([])[1] is None
```

```text
({'supported': 1, 'contradicted': 1, 'unknown': 1, 'wrong citation': 1}, 0.25)
({}, None)
```

## Reading the result

The supported fraction under the cited-source contract is one quarter. The Elm seat count is true in the directory but incorrectly attributed. Oak's missing projector field is unknown. Treating absence as a negative fact would introduce a new error. The empty answer receives an undefined fraction so it can be evaluated separately for coverage.

## Move beyond exact fields

Real text contains ranges, units, dates, exceptions and implied context. Normalize comparable quantities, retain source offsets and review ambiguous cases. Automated entailment models can help triage, but compare their judgments against independently labeled examples. Sample long answers and rare topics separately, because one overall average can hide severe failures.

At generation time provide relevant evidence and explicit permission to say a fact is unavailable. When the question depends on exact values, consider rendering from verified structured data. Recheck claims after formatting. Lower temperature may reproduce the same incorrect statement more consistently.

## Interview questions

### Why can retrieval improve recall without improving factuality?

A retriever can return the right passage alongside distracting or stale passages. The generator can still use the wrong one. Measure retrieval success and claim support on the same examples.

### Is a real URL enough for attribution?

The cited content must actually support the specific claim and version in scope. A valid link can lead to a relevant document that never states the answer.

### How would you evaluate abstention?

Include answerable and intentionally unanswerable questions. Report correct answers, unsupported answers, justified refusals and unnecessary refusals. Choose a threshold using the relative cost of each error.

## Revision

Break an answer into claims, verify source identity before values and distinguish contradiction, missing evidence and wrong attribution. Track coverage alongside support.
