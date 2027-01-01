{"id": "agentprod-loops", "p": "ai", "g": "Agentic AI", "title": "Loop prevention", "level": "Advanced", "tags": ["Detect repeated decisions without blocking useful iteration", "Production"], "prerequisites": "State signatures and repeated actions", "related": ["agentprod-limits", "pattern-reflection", "lg-cycles"], "sources": {"LangGraph · Graph recursion limits": "https://docs.langchain.com/oss/python/langgraph/errors/GRAPH_RECURSION_LIMIT", "Cemri et al. · Why do multi-agent LLM systems fail?": "https://arxiv.org/abs/2503.13657", "Anthropic · Demystifying evals for AI agents": "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents"}, "date": "2027-01-01", "module": "Production"}

## Detect repeated decisions without blocking useful iteration

An agent searches for a missing document, asks a second tool for its title and returns to the original search. Every call succeeds. A timeout will eventually stop the run, but the sequence already reveals a cycle. A useful detector needs to distinguish repeated behavior from meaningful progress.

An action signature includes the operation and normalized arguments that affect its meaning. A progress marker describes relevant changes in evidence or state. Repeating the same action after receiving a genuinely new source can be helpful. Repeating it after merely rephrasing the same note rarely helps.

## Choose the right equivalence relation

A timestamp or random call ID makes every attempt look unique. Removing the page cursor makes different pages look identical. Normalize only incidental differences such as whitespace for a case-insensitive search. Keep scope, version, cursor and operation identity when they affect results.

Use a dedicated retry policy for transient failures and a hard iteration limit as a fallback. Some cycles grow their arguments or alternate among many equivalent queries, which a simple signature cannot recognize.

```dot
"normalize action" -> "pair with evidence state"
"pair with evidence state" -> "already seen"
"already seen" -> "stop and explain" [label="yes"]
"already seen" -> "run and update evidence" [label="no"]
"run and update evidence" -> "normalize action"
```

## Worked example

A search system treats case and repeated spaces as insignificant. A lookup for a title can return a new document ID. We compare an alternating loop that learns nothing with a repeated search after an evidence change. The detector also preserves a page number to allow pagination.

## Implementation

Save as `agentprod-loops.py` and run `python agentprod-loops.py` with Python 3.11 or newer.

```python
def inspect(steps, limit):
    evidence, seen = set(), set()
    for index, (tool, query, page, found) in enumerate(steps):
        if index >= limit:
            return "limit", index
        text = " ".join(query.casefold().split())
        signature = (tool, text, page, frozenset(evidence))
        if signature in seen:
            return "cycle", index
        seen.add(signature)
        evidence.update(found)
    return "exhausted input", len(seen)

a = ("search", " Cache  notes ", 1, [])
b = ("title", "Index", 1, [])
repeat = ("search", "cache notes", 1, [])
new = ("title", "Index", 1, ["D4"])
second = ("search", "cache notes", 2, [])
tests = [
    ([a,b,repeat], 8, ("cycle",2)),
    ([a,new,repeat], 8, ("exhausted input",3)),
    ([a,second], 8, ("exhausted input",2)),
    ([a,new,repeat,new,repeat], 8, ("cycle",4)),
    ([a,b], 1, ("limit",1))
]
for steps, bound, expected in tests:
    result = inspect(steps, bound)
    assert result == expected
    print(result)
```

```text
('cycle', 2)
('exhausted input', 3)
('exhausted input', 2)
('cycle', 4)
('limit', 1)
```

## Reading the result

The first repetition sees exactly the same evidence. In the second case D4 changes the state, so one further search is admitted. Observing D4 again does not create a new fact. The fourth trace therefore stops on its fifth proposed step. Exhausting a recorded trace says nothing about whether the original user goal was met.

Copying an expanding evidence set on every step can consume quadratic space. A monotonic revision maintained by a trusted evidence store can replace the snapshot when the revision advances only for meaningful changes. A sliding window bounds memory but can miss longer cycles.

## Interview questions

### Would this stop legitimate status polling?

Yes if repeated polls have identical inputs and evidence. Give polling an explicit operation-specific policy with backoff, an attempt cap and a deadline.

### Why avoid treating a longer transcript as progress?

Repeated explanations increase transcript length without changing the decision state. Count verified observations or completed subgoals instead.

### What should happen after detection?

Freeze further actions, preserve useful evidence and expose the unresolved dependency. A bounded alternate strategy may be appropriate when it changes the available information.

## Revision

Compare meaningful actions under equivalent state, preserve real distinctions and keep an independent limit for cycles the detector misses.
