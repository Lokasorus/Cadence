{"id": "mem-episodic", "p": "ai", "g": "Agentic AI", "title": "Episodic", "level": "Intermediate", "tags": ["Retrieve a past experience with its outcome and context", "Memory"], "prerequisites": "Time ordering, event records and similarity", "related": ["mem-working", "agent-feedback", "pattern-reflection"], "sources": {"LangChain · Memory overview": "https://docs.langchain.com/oss/python/concepts/memory", "Park et al. · Generative Agents": "https://arxiv.org/abs/2304.03442", "Zhong et al. · MemoryBank": "https://arxiv.org/abs/2305.10250"}, "date": "2027-01-01", "module": "Memory"}

## Retrieve a past experience with its outcome and context

A learner previously struggled with recursion until a visual walkthrough helped. During a later session the tutor encounters a similar question. That past episode may be useful evidence for choosing an explanation. It is much weaker evidence for the claim that the learner always prefers diagrams.

Episodic memory records a particular experience. A useful record can include the task, situation, action taken, observed outcome and timestamp. The context distinguishes a successful strategy for a beginner's exercise from an unsuccessful strategy for an advanced proof. Keep the original outcome visible so the tutor can distinguish a past suggestion from something that was actually tried.

## Combine similarity and recency

A common retrieval policy ranks episodes by their relevance to the current task and how recently they occurred. Similarity can use shared tags, embeddings or a domain-specific comparison. Recency can decay smoothly instead of applying a sudden cutoff. Apply ownership and consent filters before ranking.

In this example the similarity is the intersection size divided by the union size for two sets of tags. Each fourteen days halves the recency weight. Let a be the episode age in days. The score uses two deliberately chosen weights.

```math
s(E,Q)=0.8\frac{|E\cap Q|}{|E\cup Q|}+0.2\cdot 2^{-a/14}
```

Outcomes are displayed separately. Ranking only positive episodes can hide a closely related failure that the tutor should avoid repeating.

```dot
"Current topic tags" -> "Eligible experiences"
"Owned episode store" -> "Eligible experiences"
"Eligible experiences" -> "Relevance and age"
"Relevance and age" -> "Ranked episodes"
"Ranked episodes" -> "Inspect past outcomes"
```

## Worked example

Retrieve two relevant episodes for learner A at day 28. One episode is an exact tag match from fourteen days ago. A fresher episode shares only one tag and records an unsuccessful attempt. Exclude another learner's perfect match and a record dated after the simulated query time.

## Implementation

Save as `mem-episodic.py` and run `python mem-episodic.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Episode:
    key: str
    owner: str
    day: int
    tags: frozenset
    method: str
    outcome: str

def event(key, owner, day, tags, method, outcome):
    return Episode(key, owner, day, frozenset(tags.split()), method, outcome)

episodes = [
    event("e1", "A", 14, "recursion trees", "diagram", "completed"),
    event("e2", "A", 28, "recursion", "formula", "stuck"),
    event("e3", "B", 28, "recursion trees", "video", "completed"),
    event("e4", "A", 30, "recursion trees", "tracing", "completed"),
    event("e5", "A", 27, "paging", "diagram", "completed")
]

def recall(owner, query, today, count):
    ranked = []
    for e in episodes:
        if e.owner != owner or e.day > today or not (e.tags & query):
            continue
        overlap = len(e.tags & query) / len(e.tags | query)
        recent = 2 ** (-(today-e.day)/14)
        score = 0.8*overlap + 0.2*recent
        ranked.append((score, e))
    ranked.sort(key=lambda row: (-row[0], row[1].key))
    return ranked[:max(count, 0)]

hits = recall("A", {"recursion", "trees"}, 28, 2)
for score, item in hits:
    print(item.key, f"{score:.2f}", item.method, item.outcome)
assert [item.key for _, item in hits] == ["e1", "e2"]
assert recall("A", {"networks"}, 28, 2) == []
```

```text
e1 0.90 diagram completed
e2 0.60 formula stuck
```

## Reading the result

The older exact match scores 0.8 plus 0.1, giving 0.90. The recent partial match scores 0.4 plus 0.2, giving 0.60. The tutor can propose trying another diagram and mention that the prior formula explanation left a question unresolved. The episodes do not establish that the diagram caused the better result.

The program scans the collection and sorts eligible rows. For a large history, restrict the search to the authorized partition and retrieve candidates through a tag or vector index before reranking. Evaluate whether the retrieved episodes help on later tasks using only information available at each evaluation date.

## Prevent a single event from becoming a permanent profile

A negative experience may be due to fatigue, task difficulty or an unrelated interruption. Keep episode-level evidence separate from durable preferences. Let the learner correct an outcome, delete an event or request a different method. Avoid persisting raw conversations when a smaller outcome record serves the same purpose.

## Interview questions

### Why store unsuccessful attempts?

They reveal strategies that may need adjustment and provide context for repeated confusion. They should inform a new choice without permanently ruling out a method.

### What problem do future events create during evaluation?

Retrieval would use information the assistant did not have at the simulated decision time. This can inflate estimates of how useful memory will be.

### How should the half-life be selected?

Compare several values on realistic time-ordered tasks. Stable knowledge may remain useful longer than a preference tied to a short study session.

## Revision

Keep episodes tied to a person, situation, time and outcome. Rank relevant experiences without turning an isolated event into an unqualified personal fact.
