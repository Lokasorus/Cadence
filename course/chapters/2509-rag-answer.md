{"id": "rag-answer", "p": "ai", "g": "Generative AI", "title": "Answer generation", "level": "Intermediate", "tags": ["Generate a useful answer when some evidence is missing", "RAG"], "prerequisites": "Evidence selection, structured output and citations", "related": ["rag-context", "rag-retrieval", "llm-structured"], "sources": {"Lewis et al. · Retrieval-augmented generation": "https://arxiv.org/abs/2005.11401", "Gao et al. · Enabling large language models to generate text with citations": "https://arxiv.org/abs/2305.14627", "OpenAI API · Prompt engineering": "https://platform.openai.com/docs/guides/prompt-engineering"}, "date": "2027-01-01", "module": "RAG"}

## Generate a useful answer when some evidence is missing

A user asks when a lab report is due and whether late uploads are accepted. The retrieved notice states the due date but says nothing about late uploads. A fluent model might complete the answer with a typical grace period. A grounded assistant should give the supported date and mark the remaining policy as unknown.

## Define the response contract before calling a model

Break the requested answer into fields or claims. Associate every supported claim with one or more evidence IDs from the current context. Distinguish unavailable evidence from conflicting evidence and from a known negative statement. An explicit rule saying late uploads are forbidden supports a negative answer. Silence does not.

A prompt can state that supplied sources are the only basis for course-specific claims, require a source for each answer and specify how uncertainty should appear. Preserve the question alongside the evidence. Return a structured draft that an application can check before turning it into readable prose. When exact dates or numbers matter, a deterministic formatter can preserve approved values.

## Make conflict handling a deliberate choice

Two versions may disagree because one supersedes the other. Where authority and time resolve the issue, choose the active version upstream. If two equally current sources disagree and the policy cannot decide, surface the conflict with both references. Repetition of the same claim by several derivative passages is not independent verification.

```dot
"Requested facts" -> "Group evidence by field"
"Group evidence by field" -> "One supported value"
"Group evidence by field" -> "No value"
"Group evidence by field" -> "Conflicting values"
"One supported value" -> "Cited answer"
"No value" -> "Explicit gap"
"Conflicting values" -> "Request review"
```

## Worked example

Use a frozen set of independently verified fact records to isolate answer assembly. Two notices agree about the deadline, none mentions the late policy, and two disagree about the room. Generate a structured status for each requested field. Then render a short answer without filling missing values. The same source can support several different fields.

## Implementation

Save as `rag-answer.py` and run `python rag-answer.py` with Python 3.11 or newer.

```python
from collections import defaultdict

facts = [("N1", "deadline", "Friday"), ("N2", "deadline", "Friday"),
         ("N1", "room", "Oak"), ("N3", "room", "Elm")]
fields = ["deadline", "late policy", "room"]

def decide(records, fields):
    evidence = defaultdict(lambda: defaultdict(set))
    for source, field, value in records:
        evidence[field][value].add(source)
    result = []
    for field in fields:
        values = evidence[field]
        state = "unknown" if not values else "supported" if len(values) == 1 else "conflict"
        result.append((field, state, [(v, sorted(values[v])) for v in sorted(values)]))
    return result

def render(record):
    field, state, values = record
    if state == "unknown":
        return f"{field} is not stated in the supplied sources."
    pieces = [v + " [" + ", ".join(refs) + "]" for v, refs in values]
    if state == "conflict":
        return f"Check {field}. Sources disagree between " + " and ".join(pieces) + "."
    return f"{field} is {pieces[0]}."

draft = decide(facts, fields)
for record in draft:
    print(render(record))
assert [r[1] for r in draft] == ["supported", "unknown", "conflict"]
assert decide(facts + [facts[0]], fields) == draft
assert decide(facts + [("N4", "late policy", "No late uploads")], fields)[1][1] == "supported"
```

```text
deadline is Friday [N1, N2].
late policy is not stated in the supplied sources.
Check room. Sources disagree between Elm [N3] and Oak [N1].
```

## Reading the result

The deadline appears once with two citations. A repeated N1 record does not increase the number of distinct references. The missing policy produces a gap, while the conflicting rooms remain visible with their individual sources. Supplying an explicit negative rule changes the status from unknown to supported.

This generator handles exact canonical values. It assumes a previous step established the scope and truth of each extracted record. A free-text model can misread a passage before this stage. Verify extraction against source spans, normalize equivalent representations carefully and preserve units and effective dates. Friday alone may be ambiguous without a calendar date.

## Evaluate what reaches the user

Check the final text after formatting. A rendering bug can attach the right source to the wrong clause. Measure claim support, coverage of requested fields and unnecessary abstention. Include examples with explicit negative rules, no evidence and equally authoritative disagreement. For an open-ended explanation, review whether the answer preserved conditions and exceptions instead of merely repeating a related line.

## Interview questions

### Why give a partial answer?

An independently supported field may still be useful. If missing information changes the meaning of the supplied fact, explain that dependency and avoid drawing a combined conclusion.

### Can a model decide authority by counting sources?

Several passages may copy one outdated document. Use source provenance, version rules and an explicit authority policy. Count agreement only after those checks.

### Why retain a structured draft?

It makes missing evidence, conflicts and claim-to-source links inspectable. The renderer and verifier can be tested separately from the retrieval or generation component.

## Revision

List requested facts, resolve each against eligible evidence and distinguish supported, missing and conflicting states. Verify the final wording as well as the draft.
