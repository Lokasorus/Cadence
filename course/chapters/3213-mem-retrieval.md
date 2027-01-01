{"id": "mem-retrieval", "p": "ai", "g": "Agentic AI", "title": "Retrieval", "level": "Advanced", "tags": ["Retrieve a small, varied set of memories for one decision", "Memory"], "prerequisites": "Scoped memory, similarity and retrieval evaluation", "related": ["mem-vector", "mem-context", "mem-semantic"], "sources": {"Carbonell and Goldstein · Diversity-based reranking with MMR": "https://www.cs.cmu.edu/~jgc/publication/The_Use_MMR_Diversity_Based_LTMIR_1998.pdf", "LangChain · Long-term memory": "https://docs.langchain.com/oss/python/langchain/long-term-memory", "LangChain · Context engineering in agents": "https://docs.langchain.com/oss/python/langchain/context-engineering", "Sentence Transformers · Semantic search": "https://www.sbert.net/examples/sentence_transformer/applications/semantic-search/README.html", "Sentence Transformers · Retrieve and re-rank": "https://www.sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html"}, "date": "2027-01-01", "module": "Memory"}

## Retrieve a small, varied set of memories for one decision

A learner asks for a short explanation of graph traversal with a Python example. The memory store contains three almost identical graph notes, a preference for Python, and an unrelated scheduling reminder. A ranking based only on topical similarity may spend every slot on repeated definitions and omit the language preference that would improve the answer.

Memory retrieval combines eligibility, relevance and selection. Eligibility determines which records may participate. Relevance estimates how useful a record is for the current task. Selection determines which combination earns a place in the model's limited context. A final check can remove superseded facts and conflicting instructions before rendering the prompt.

## Penalize redundant evidence

Maximal marginal relevance is a greedy way to balance query relevance with novelty relative to already selected results. At each step, choose a candidate with high relevance and low similarity to its closest selected record. The first selection has no redundancy penalty. A parameter controls how strongly relevance matters.

```math
\operatorname{score}(x)=\lambda R(x,q)-(1-\lambda)\max_{s\in S}\operatorname{sim}(x,s)
```

Here R is a supplied relevance estimate and similarity is tag overlap measured by Jaccard similarity. The scores have comparable ranges by construction. A real application should measure whether those scales and weights work together. Too much novelty can reward an unrelated memory simply because it is different.

```dot
"Current task" -> "Filter by scope"
"Filter by scope" -> "Relevant candidates"
"Relevant candidates" -> "Choose best gain"
"Choose best gain" -> "Update redundancy"
"Update redundancy" -> "Choose best gain"
"Choose best gain" -> "Bounded evidence set"
```

## Worked example

There are two memory slots. The top two graph notes have nearly identical relevance and exactly the same tags. A Python preference has a slightly lower relevance score but no tag overlap with the first note. Compare a pure relevance ranking with a mixed objective. Exclude weak records and other learners before scoring.

## Implementation

Save as `mem-retrieval.py` and run `python mem-retrieval.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Hit:
    key: str
    owner: str
    tags: frozenset
    relevance: float

hits = [
    Hit("g1", "A", frozenset({"graph", "bfs"}), 0.95),
    Hit("g2", "A", frozenset({"graph", "bfs"}), 0.92),
    Hit("py", "A", frozenset({"language", "python"}), 0.78),
    Hit("clock", "A", frozenset({"calendar"}), 0.12),
    Hit("other", "B", frozenset({"graph"}), 1.0)
]

def overlap(a, b):
    union = a.tags | b.tags
    return len(a.tags & b.tags) / len(union) if union else 0.0

def retrieve(owner, k, weight):
    if not 0 <= weight <= 1:
        raise ValueError("weight outside range")
    pool = [h for h in hits if h.owner == owner and h.relevance >= 0.5]
    selected = []
    while pool and len(selected) < k:
        def gain(h):
            penalty = max((overlap(h, chosen) for chosen in selected), default=0)
            return weight*h.relevance - (1-weight)*penalty
        best = min(pool, key=lambda h: (-gain(h), h.key))
        if gain(best) <= 0:
            break
        selected.append(best)
        pool.remove(best)
    return [h.key for h in selected]

print(retrieve("A", 2, 1.0))
print(retrieve("A", 2, 0.65))
assert retrieve("A", 2, 0.65) == ["g1", "py"]
assert retrieve("C", 3, 0.65) == []
assert "clock" not in retrieve("A", 5, 1)
```

```text
['g1', 'g2']
['g1', 'py']
```

## Reading the result

Pure relevance selects both graph notes. At weight 0.65 the second graph note receives 0.598 minus 0.35, giving 0.248. The preference receives 0.507 without a penalty. Both are above the relevance floor, but the preference adds more under this objective. The program stops when no positive gain remains. With zero relevance weight even the first candidate scores zero, so this particular policy returns nothing.

The straightforward implementation compares every remaining candidate against every selected result on each round. For N candidates and K slots it can make O(NK²) similarity comparisons. Caching the largest overlap for each candidate and updating it after every selection reduces the count to O(NK).

## Evaluate the final decision

Build test questions with known useful memories, irrelevant distractors and current corrections. Compare recall, redundancy and final answer quality against simple top-K retrieval. Include a no-memory baseline. A diverse set can still be wrong if a required source is omitted, so reserve mandatory facts before optimizing optional material.

## Interview questions

### Why filter by relevance before rewarding diversity?

An unrelated record can have zero overlap with the selected items. A minimum relevance requirement keeps novelty from becoming the sole reason for inclusion.

### Should a confirmed correction compete with old memories?

Resolve superseded versions before ranking. A similarity score cannot determine which fact the learner has corrected.

### How would you measure whether a memory was useful?

Compare otherwise identical answers with and without the selected record. Check task correctness and the risk of introducing personal details that the answer did not require.

## Revision

Retrieve permitted current records, score their relevance and choose complementary evidence within the context limit. Evaluate the downstream task as well as the ranked list.
