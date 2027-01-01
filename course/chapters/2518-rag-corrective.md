{"id": "rag-corrective", "p": "ai", "g": "Generative AI", "title": "Corrective RAG", "level": "Advanced", "tags": ["Detect weak evidence and select a repair that addresses the failure", "RAG"], "prerequisites": "Evidence quality, retrieval failure and bounded retries", "related": ["rag-agentic", "rag-transform", "rag-citations"], "sources": {"Yan et al. · Corrective retrieval augmented generation": "https://arxiv.org/abs/2401.15884", "Asai et al. · Self-RAG": "https://arxiv.org/abs/2310.11511"}, "date": "2027-01-01", "module": "RAG"}

## Detect weak evidence and select a repair that addresses the failure

A retrieval system finds a page titled Registration dates. It mentions last year's course and omits the student's current semester. The lexical match is strong. The evidence is still inadequate. A corrective pipeline evaluates retrieved material before committing to an answer, then chooses a targeted recovery path.

Corrective RAG research explores grading retrieved documents, refining knowledge and seeking additional sources when the first set is weak. An application can implement a narrower version with trusted sources and deterministic checks. A quality evaluator may use a learned relevance score, verification rules or both. The key decision is whether the evidence satisfies the question's actual requirements.

## Distinguish failure classes

A good passage with a noisy surrounding section may need focused extraction. A result with a stale semester needs a fresh snapshot. A query with an ambiguous abbreviation may need clarification. A correctly scoped source that states no deadline exists supports a negative answer. A failed lookup does not. Each of these conditions calls for a different response.

Changing the search query cannot restore missing data to an index. Likewise, retrieving a dozen more copies of a stale passage will not update it. Give each corrective action a reason, a budget and a final validation step. Preserve the original access scope throughout.

```dot
"Retrieved records" -> "Check term and field"
"Check term and field" -> "Supported answer"
"Check term and field" -> "Refresh approved source"
"Refresh approved source" -> "Validate replacement"
"Validate replacement" -> "Answer or abstain"
```

## Worked example

For an official registration deadline require an authorized record for term T2 with a nonempty deadline and a source ID. An empty eligible set can trigger a single read from an approved current directory. Conflicting current values cause review instead of another automatic choice. Simulate four paths and count how often the backup source runs.

## Implementation

Save as `rag-corrective.py` and run `python rag-corrective.py` with Python 3.11 or newer.

```python
def assess(rows, term):
    valid = [(r["deadline"], r["id"]) for r in rows
             if r.get("term") == term and r.get("official") is True
             and r.get("deadline") and r.get("id")]
    values = {value for value, source in valid}
    if not values:
        return "missing", None
    if len(values) > 1:
        return "conflict", None
    return "supported", sorted(valid)[0]

def correct(initial, refresh, term):
    state, fact = assess(initial, term)
    log = [state]
    if state == "missing":
        state, fact = assess(refresh(term), term)
        log.extend(["refresh", state])
    return fact, log

stale = {"term": "T1", "deadline": "May 7", "id": "A", "official": True}
current = dict(stale, term="T2", deadline="May 9", id="B")
other = dict(current, deadline="May 10", id="C")
calls = []
def directory(term):
    calls.append(term)
    return [current]

for rows in [[current], [stale], [current, other]]:
    print(correct(rows, directory, "T2"))
print(correct([stale], lambda _: [stale], "T2"))
assert calls == ["T2"]
assert correct([], lambda _: [dict(current, official=False)], "T2")[0] is None
```

```text
(('May 9', 'B'), ['supported'])
(('May 9', 'B'), ['missing', 'refresh', 'supported'])
(None, ['conflict'])
(None, ['missing', 'refresh', 'missing'])
```

## Reading the result

The valid result bypasses correction. The stale record produces a missing status for the requested term, and one refresh supplies the current fact. Two equally authorized but incompatible current deadlines produce a conflict. A second stale result remains unsupported. The program never substitutes a previous semester's value for the current one.

The official flag and semester are trusted ingestion metadata in the exercise. An arbitrary passage claiming to be official cannot supply its own authority. A real system should validate date formats, distinguish the actual year, check effective dates and verify the final answer against the cited source.

## Calibrate the correction gate

Evaluate the gate on labeled retrieval sets. A false acceptance sends inadequate evidence to the generator. A false rejection adds work and can replace a good result with worse evidence. Compare quality before and after repair, correction frequency, extra latency and cases where an answer became worse. Include an explicit no-answer set.

A learned quality score may be useful when exact fields are absent. Select thresholds on development data and keep a region for ambiguity. Record both original and replacement IDs so reviewers can reconstruct the decision.

## Interview questions

### How is this different from retrying a network error?

A network retry addresses transport failure. Corrective retrieval addresses evidence quality even when the first request completed successfully. Repeating the same valid but stale search is unlikely to help.

### Why avoid arbitrary fallback sources?

A broader source can change authority, privacy and freshness assumptions. Use approved sources under the same access restrictions and revalidate the retrieved claims.

### What if the generator invents a value despite valid retrieval?

The retrieval gate has done its job. Add a separate claim-to-source check or a deterministic renderer for the value instead of increasing retrieval depth.

## Revision

Classify the evidence failure, choose a targeted bounded repair and grade the replacement independently. Preserve conflicts and abstain when support remains insufficient.
