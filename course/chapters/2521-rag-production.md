{"id": "rag-production", "p": "ai", "g": "Generative AI", "title": "Production", "level": "Advanced", "tags": ["Keep a retrieval service consistent during updates and failures", "RAG"], "prerequisites": "Corpus snapshots, time budgets and retrieval evaluation", "related": ["rag-storage", "rag-evaluation", "rag-corrective"], "sources": {"LangChain · Retrieval": "https://docs.langchain.com/oss/python/langchain/retrieval", "Gao et al. · Retrieval-augmented generation for large language models": "https://arxiv.org/abs/2312.10997", "Anthropic · Effective context engineering for AI agents": "https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents"}, "date": "2027-01-01", "module": "RAG"}

## Keep a retrieval service consistent during updates and failures

A production course assistant is answering questions while an index rebuild finishes. One user loses access to a course. Another asks a question already answered yesterday. A third request arrives during a slow reranking call. A high offline accuracy score says little about whether the service can handle these changes without serving obsolete or unauthorized evidence.

## Define request invariants

Resolve the authenticated scope, current corpus generation, compatible query encoder and answer policy at request start. Pass that snapshot through retrieval, reranking, evidence packing and citation resolution. A cache key should include every input that affects eligibility or answer meaning. If the question depends on earlier turns or the current date, those factors also need a representation or the response should bypass caching.

Check access before returning a cached response. Expiration limits the age of stored content but cannot enforce immediate revocation. Use scoped caches, policy revisions and a current authorization decision. Recheck sensitive permissions when handing back a result from a long-running operation. Clear or retire unreachable entries according to retention policy.

## Plan a bounded failure path

Give the whole request a deadline. Reserve time for formatting and verification before launching optional stages. If a reranker becomes slow, a service may use already authorized search results if they meet the evidence requirement. If no reliable passage exists, return an explicit unavailable response. A fallback that invents a deadline defeats the purpose of retrieval.

```dot
"Authorized scope" -> "Versioned cache key"
"Versioned cache key" -> "Return checked hit"
"Versioned cache key" -> "Retrieve snapshot"
"Retrieve snapshot" -> "Optional reranking"
"Optional reranking" -> "Verify and publish"
"Retrieve snapshot" -> "Unavailable" [label="missing"]
```

## Worked example

Use an in-memory directory with two index generations and a deterministic latency budget. A search costs 20 units, optional reranking costs 30 and response verification reserves ten. Make the same request twice, switch the corpus version, reduce the budget and revoke access. Inspect which path served each response.

## Implementation

Save as `rag-production.py` and run `python rag-production.py` with Python 3.11 or newer.

```python
class Reader:
    def __init__(self):
        self.index = {1: {"deadline": ("Friday", "N1")},
                      2: {"deadline": ("Monday", "N2")}}
        self.active = 1
        self.grants = {"Ada": {"OS"}}
        self.cache = {}

    def ask(self, user, course, question, budget):
        if course != "OS" or course not in self.grants.get(user, set()):
            return "denied", None
        version = self.active
        key = (user, course, question, version, "encoder-1", "answer-1")
        if budget < 10:
            return "timeout", None
        if key in self.cache:
            return "hit", self.cache[key]
        if budget < 30:
            return "timeout", None
        row = self.index[version].get(question)
        if row is None:
            return "unavailable", None
        mode = "rerank budget" if budget >= 60 else "basic"
        value, source = row
        result = f"{value} [{source}@{version}]"
        self.cache[key] = result
        return mode, result

reader = Reader()
def ask():
    return reader.ask("Ada", "OS", "deadline", 65)

print(ask())
print(ask())
reader.active = 2
assert reader.ask("Ada", "OS", "deadline", 25)[0] == "timeout"
print(reader.ask("Ada", "OS", "deadline", 35))
assert ask() == ("hit", "Monday [N2@2]")
assert reader.ask("Ada", "OS", "room", 65) == ("unavailable", None)
reader.grants["Ada"].clear()
print(ask())
assert ask() == ("denied", None)
```

```text
('rerank budget', 'Friday [N1@1]')
('hit', 'Friday [N1@1]')
('basic', 'Monday [N2@2]')
('denied', None)
```

## Reading the result

Version one returns Friday and the second request uses the cache. Version two has a different key. An insufficient budget returns a timeout without falling back to version one. The 35-unit request retrieves the new fact and reserves the verification cost. Revocation blocks the cached response even though the entry is still in memory.

This simulation has exactly one canonical record per question, so reranking cannot change its answer. The branch labels indicate budget availability only. A real reranker may change the result. Avoid sharing degraded answers with a higher-quality path unless the response contract is identical. The in-process authorization check assumes no concurrent changes during a single call.

## Observe and roll back

Record request IDs, index generation, candidate count, evidence IDs, cache path, stage latency and support status subject to data minimization. Monitor unsupported claims, access denials, stale-source reports and tail latency by revision. Shadow a new index on permitted evaluation traffic and compare it with the active one. Route back only to a compatible generation whose content and access rules remain valid.

## Interview questions

### Why include the encoder version in a cache key?

A changed encoder can retrieve different evidence for the same question. A cached answer would hide that change during evaluation and might reference an incompatible index.

### Can the service answer from an old snapshot during an outage?

Only when freshness requirements, current permissions and a defined fallback policy allow it. A superseded or revoked record must not reappear simply because the primary store is slow.

### How can a good offline score conceal an operational problem?

Offline cases often use a fixed index and ample time. Real requests can fail during updates, truncation, cache reuse and timeouts. Add integration tests for those transitions.

## Revision

Bind requests to one authorized generation, budget optional work and verify cache behavior during updates and revocation. Monitor the evidence path as well as the final response.
