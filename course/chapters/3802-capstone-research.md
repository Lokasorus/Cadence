{"id": "capstone-research", "p": "ai", "g": "Agentic AI", "title": "Research assistant", "level": "Advanced", "tags": ["Build an evidence-seeking assistant that stops with an honest gap", "Projects"], "prerequisites": "Retrieval, source attribution and stopping conditions", "related": ["multi-research", "rag-citations", "agentprod-loops"], "sources": {"Anthropic · Building a multi-agent research system": "https://www.anthropic.com/engineering/multi-agent-research-system", "LangGraph · Build a custom RAG agent": "https://docs.langchain.com/oss/python/langgraph/agentic-rag", "Anthropic · Writing effective tools for agents": "https://www.anthropic.com/engineering/writing-tools-for-agents"}, "date": "2027-01-01", "module": "Projects"}

## Build an evidence-seeking assistant that stops with an honest gap

A researcher asks which release introduced a feature and where it was first documented. An initial search may return a summary containing only the version. A useful assistant can follow a reference in that summary, look for a separate documentation record and stop once both claims are supported.

Represent the question as slots, each with an admissible evidence type. An announcement can support the release version. A manual can support the documentation section. A commentary page can provide leads while remaining ineligible to decide either claim. This distinction prevents a topical page from becoming a citation merely because retrieval ranked it highly.

## Choose actions from what remains unknown

Keep a frontier of candidate documents, a visited set and an evidence ledger. Inspect one document per action. Add its permitted links to the frontier and record eligible observations. When no open slots remain, synthesize the answer with locators. When the budget or frontier runs out, report exactly what remains unknown.

This project uses structured local records to isolate research control from language generation. In a text pipeline a model could propose a field and source span. Verify the span and document revision before committing the observation.

```dot
"two open claims" -> "read lead"
"read lead" -> "follow references"
"follow references" -> "verify source type"
"verify source type" -> "update ledger"
"update ledger" -> "follow references" [label="gap"]
"update ledger" -> "cited answer or gap"
```

## Worked example

A fictional release guide mentions version 4 and links to two primary records. The actual release note says version 5. A cycle links back to the guide. The assistant should ignore the unsupported number, avoid paying twice for the same document and show an incomplete answer under a tight budget.

## Implementation

Save as `capstone-research.py` and run `python capstone-research.py` with Python 3.11 or newer.

```python
from collections import deque
from dataclasses import dataclass

@dataclass(frozen=True)
class Doc:
    kind: str
    facts: dict
    links: tuple

library = {
    "guide": Doc("overview", {"version":"4"}, ("release","guide","manual")),
    "release": Doc("announcement", {"version":"5"}, ("manual",)),
    "manual": Doc("reference", {"section":"3.2"}, ("guide",))
}
required = {"version":"announcement", "section":"reference"}

def research(start, budget):
    queue, visited, evidence = deque([start]), set(), {}
    while queue and len(visited) < budget and len(evidence) < len(required):
        key = queue.popleft()
        if key in visited:
            continue
        visited.add(key)
        doc = library.get(key)
        if doc is None:
            continue
        for field, kind in required.items():
            if kind == doc.kind and field in doc.facts:
                evidence.setdefault(field, (doc.facts[field], key))
        queue.extend(k for k in doc.links if k not in visited)
    missing = sorted(required.keys() - evidence.keys())
    return evidence, missing, len(visited)

def render(result):
    evidence, missing, reads = result
    for field, (value, key) in evidence.items():
        print(field, value, "[" + key + "]")
    print("missing", missing, "reads", reads)

full = research("guide", 4)
short = research("guide", 2)
assert full == ({"version":("5","release"), "section":("3.2","manual")}, [], 3)
assert short[1] == ["section"]
assert research("unknown", 4)[0] == {}
render(full)
render(short)
```

```text
version 5 [release]
section 3.2 [manual]
missing [] reads 3
version 5 [release]
missing ['section'] reads 2
```

## Reading the result

The guide is a route to evidence. Only the announcement fills the version slot. The manual fills the remaining slot on the third distinct read. With two reads, the response contains the supported version and a visible section gap. The cyclic link never creates a new read.

With a fixed number of fields the traversal costs O(V + E) for visited documents and examined links. A high-degree page can still create a large frontier. Bound link intake, source domains and downloaded bytes in an online implementation. Cache only within the reader's authorized scope.

This first-eligible policy assumes one authoritative record per field. For contested research require corroboration, preserve contradictory sources and add a review state. Evaluate citation precision separately from claim coverage and budget consumption.

## Interview questions

### Why avoid filling the version from the overview?

The assignment requires an announcement. Taking the convenient value would yield a complete-looking but incorrect answer.

### How would you prioritize a large frontier?

Rank trusted candidates by their expected contribution to missing fields and retrieval cost. Preserve some exploration for less obvious sources.

### What if a primary document changes later?

Store its version or retrieval timestamp with the locator. Invalidate dependent claims when the underlying evidence changes.

## Revision

Turn unanswered claims into retrieval actions, verify source roles and report exactly which evidence the budget failed to obtain.
