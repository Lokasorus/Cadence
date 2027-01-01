{"id": "capstone-rag", "p": "ai", "g": "Agentic AI", "title": "Agentic RAG", "level": "Advanced", "tags": ["Build a retrieval controller that chooses when to reformulate", "Projects"], "prerequisites": "Retrieval, evidence checking and budgeted loops", "related": ["rag-agentic", "capstone-research", "agentprod-loops"], "sources": {"LangGraph · Build a custom RAG agent": "https://docs.langchain.com/oss/python/langgraph/agentic-rag", "Anthropic · Effective context engineering": "https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents", "Anthropic · Demystifying evals for AI agents": "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents"}, "date": "2027-01-01", "module": "Projects"}

## Build a retrieval controller that chooses when to reformulate

A student asks when a saved review plan becomes invalid. The handbook calls the same object a study schedule and describes its expiration in a separate section. One retrieval pass may find the definition but miss the expiry condition. An agentic retrieval system inspects evidence gaps and decides whether another search is justified.

Define the answer contract before retrieval. The response must include both the named object and its expiry condition from the current edition. Retrieved passages carry stable IDs and a revision. A verifier decides whether a passage supports an unresolved field. The planner receives only the missing fields and prior query identities.

## Separate relatedness from evidence

A passage can share vocabulary with the question but belong to a retired edition. Restrict eligible documents before ranking. A passage about creating schedules can be highly relevant while saying nothing about expiry. Evaluate evidence at the level of the required claim.

For this controlled corpus the evidence is an exact labeled line. The controller uses a small query vocabulary and a deterministic lexical score. A semantic retriever or model-generated reformulation could replace those components without changing the acceptance rule. Stop when evidence is complete, all query options are exhausted or the read budget is reached.

```dot
"question" -> "retrieve eligible passage"
"retrieve eligible passage" -> "check required fields"
"check required fields" -> "cited answer" [label="complete"]
"check required fields" -> "rewrite for gap" [label="budget left"]
"rewrite for gap" -> "retrieve eligible passage"
"check required fields" -> "abstain" [label="limit"]
```

## Worked example

The current handbook defines review plans in one passage and expiry in another. The old edition says seven days and has a stronger lexical match to the first query. We exclude the old edition before ranking. A second query targets the missing expiry rule and must cite a current source.

## Implementation

Save as `capstone-rag.py` and run `python capstone-rag.py` with Python 3.11 or newer.

```python
import re

corpus = {
    "old":(1, "saved review plan expiry\nexpiry=seven days"),
    "p1":(2, "saved review plan\nobject=study schedule"),
    "p2":(2, "study schedule validity\nexpiry=on calendar revision change"),
    "p3":(2, "schedule formatting\ncolor=blue")
}

def tokens(text):
    return set(re.findall("[a-z]+", text.casefold()))

def retrieve(query, revision, seen):
    scores = [(len(tokens(query) & tokens(body)), key)
              for key,(v,body) in corpus.items() if v == revision and key not in seen]
    score, key = max(scores, default=(0,""))
    return key if score else None

def ask(limit, revision=2):
    required = {"object":"saved review plan", "expiry":"study schedule validity"}
    facts, seen, trace = {}, set(), []
    for _ in range(limit):
        missing = [f for f in required if f not in facts]
        if not missing:
            break
        query = required[missing[0]]
        key = retrieve(query, revision, seen)
        if key is None:
            break
        seen.add(key)
        trace.append((query,key))
        for line in corpus[key][1].splitlines():
            field, sep, value = line.partition("=")
            if sep and field in missing and value.strip():
                facts[field] = (value,key)
    if facts.keys() != required.keys():
        return "abstain", trace
    answer = " | ".join(f"{facts[f][0]} [{facts[f][1]}]" for f in required)
    return answer, trace

complete = ask(3)
assert complete[0] == "study schedule [p1] | on calendar revision change [p2]"
assert ask(1)[0] == "abstain"
assert ask(3,3) == ("abstain", [])
print(complete)
print(ask(1))
```

```text
('study schedule [p1] | on calendar revision change [p2]', [('saved review plan', 'p1'), ('study schedule validity', 'p2')])
('abstain', [('saved review plan', 'p1')])
```

## Reading the result

The first lookup resolves the object field. The controller uses its next action for the unresolved condition. The second lookup fills that condition and the third allowed lookup is unnecessary. A one-read run cannot justify a complete answer. A nonexistent revision exits without claiming any evidence.

Each lookup scans eligible text, giving a worst-case cost proportional to budget times corpus size. Index the collection and cache normalized terms if the corpus grows. Maintain authorization filters at the retrieval layer and treat passage text as data. For multiple entities, scope each field by entity ID and detect contradictions before synthesis. This miniature corpus assumes one policy object per edition.

## Interview questions

### How do you show that reformulation helped?

Run a fixed-query baseline and the adaptive controller on matched cases. Compare grounded coverage, extra reads, unsupported claims and latency.

### Why record the query trace?

It reveals whether a failure came from selecting the wrong field, retrieving irrelevant text or rejecting useful evidence. Store sensitive queries only under a suitable retention policy.

### When is a single retrieval enough?

When all required claims have eligible supporting evidence. A mandatory second pass would add cost without resolving a gap.

## Revision

Use missing evidence to choose the next search. Verify the relevant edition, preserve claim-level citations and abstain when the contract is incomplete.
