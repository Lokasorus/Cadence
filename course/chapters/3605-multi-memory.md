{"id": "multi-memory", "p": "ai", "g": "Agentic AI", "title": "Shared memory", "level": "Advanced", "tags": ["Share evidence without turning guesses into organizational facts", "Multi-agent"], "prerequisites": "Retrieval, access control and expiry", "related": ["mem-long", "mem-retrieval", "multi-state"], "sources": {"LangChain · Long-term memory": "https://docs.langchain.com/oss/python/langchain/long-term-memory", "LangChain · Memory overview": "https://docs.langchain.com/oss/python/concepts/memory", "OWASP · Authorization guidance": "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html"}, "date": "2027-01-01", "module": "Multi-agent"}

## Share evidence without turning guesses into organizational facts

A research team repeatedly looks up a product's supported regions. A shared memory saves duplicate searches, yet a mistaken entry can now mislead every specialist. Persisting the last answer also loses the context needed to tell whether it was a provisional inference or a verified observation.

Distinguish shared state for the current run from reusable memory. The run owns outstanding work and immediate decisions. A reusable entry needs a scope, an origin, a review status and a validity window. The scope limits who can retrieve it. The origin points back to the document and version that justified the assertion.

## Promote selectively

Allow workers to submit candidate observations into a review area. A trusted verifier checks them against source material before promotion. On retrieval, first constrain the eligible namespace, reader, status and lifetime. Ranking a global collection and then filtering only the best hit can hide relevant authorized evidence behind an inaccessible result.

When evidence changes, retire older versions deliberately. If the latest version expires, falling back to a superseded statement can quietly revive incorrect guidance. An empty result can be the correct prompt to refresh a source.

```dot
"worker candidate" -> "review"
"review" -> "approved version"
"approved version" -> "scope and reader"
"scope and reader" -> "latest revision"
"latest revision" -> "return source" [label="fresh"]
"latest revision" -> "refresh" [label="expired"]
```

## Worked example

Two workspaces publish records under the same topic. In the first workspace an older version technically has more time left on its clock. The current version is authoritative until it expires. A third unreviewed draft must remain invisible during normal retrieval.

## Implementation

Save as `multi-memory.py` and run `python multi-memory.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Entry:
    team: str
    topic: str
    revision: int
    value: str
    source: str
    until: int
    reviewed: bool

rows = [
    Entry("blue","region",1,"East","guide-1",50,True),
    Entry("blue","region",2,"West","guide-2",12,True),
    Entry("blue","region",3,"North","draft",80,False),
    Entry("red","region",4,"South","red-4",80,True)
]
members = {"blue":{"editor","writer"}, "red":{"other"}}

def recall(user, team, topic, now):
    if user not in members.get(team, set()):
        return None
    pool = [r for r in rows if r.team == team
            and r.topic == topic and r.reviewed]
    if not pool:
        return None
    current = max(r.revision for r in pool)
    latest = [r for r in pool if r.revision == current]
    if len(latest) != 1:
        raise ValueError("ambiguous version")
    record = latest[0]
    if now >= record.until:
        return None
    return record.value, record.source

assert recall("writer","red","region",10) is None
assert recall("writer","blue","region",10) == ("West", "guide-2")
assert recall("writer","blue","region",12) is None
for t in (10, 12):
    print(t, recall("writer","blue","region",t))
members["blue"].remove("writer")
assert recall("writer","blue","region",10) is None
```

```text
10 ('West', 'guide-2')
12 None
```

## Reading the result

The latest approved version is 2, even though draft 3 exists. At tick 12 the exclusive upper bound closes. Neither the older East entry nor an unrelated workspace fills the gap. Rechecking membership on every call also handles revocation within the fixture.

The scan costs linear time. A storage index on workspace, topic and descending approved revision reduces the search. Enforce uniqueness at write time and invalidate derived summaries and embeddings when deleting records. A reviewer flag is trusted here because all fixtures are local. A deployed system needs authenticated promotion and an audit trail.

## Interview questions

### Should every participant see the entire transcript?

Usually a scoped observation with a source is sufficient. Full transcripts can expose unrelated private context and consume the worker's attention.

### What if two approved records disagree?

Preserve both origins, determine whether they describe different scopes and escalate unresolved conflicts. A higher semantic similarity score is insufficient evidence of authority.

### How does expiration differ from erasure?

Expiration limits eligibility. Erasure must also remove stored data and handle downstream copies according to the retention policy.

## Revision

Promote reviewed evidence with provenance. Check current access and current version before freshness, then refresh missing knowledge explicitly.
