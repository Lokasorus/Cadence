{"id": "multi-research", "p": "ai", "g": "Agentic AI", "title": "Research", "level": "Advanced", "tags": ["Synthesize parallel research without counting mirrors as confirmation", "Multi-agent"], "prerequisites": "Evidence extraction and independent searches", "related": ["multi-workers", "rag-citations", "project-papers"], "sources": {"Anthropic · Building a multi-agent research system": "https://www.anthropic.com/engineering/multi-agent-research-system", "Anthropic · Effective context engineering": "https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents", "Cemri et al. · Why do multi-agent LLM systems fail?": "https://arxiv.org/abs/2503.13657"}, "date": "2027-01-01", "module": "Multi-agent"}

## Synthesize parallel research without counting mirrors as confirmation

A researcher comparing two storage engines finds three articles that agree on a performance number. All three may repeat the same benchmark. Sending three independent search agents can diversify discovery while still returning a single underlying observation. Track where the measurement originated before counting support.

Split the brief by evidence needs. One worker looks for measurements, another for workload definitions and another for counterexamples. Give each a clear inclusion rule and ask for source identity, original study, workload, units and outcome. The parent joins observations by claim and experimental conditions.

## Separate discovery from corroboration

Several pages can lead to the same primary report. Preserve their locators for traceability while giving the shared origin a single vote. Conversely, two independent runs can disagree for valid reasons such as different hardware or cache state. Restrict comparison to like conditions and keep conflicting values visible.

Search generally has diminishing returns. Stop when required cells have enough independent evidence, when further queries retrieve only duplicates or when the budget expires. State which condition ended the search. A coverage gap is part of the result.

```dot
"measurement search" -> "evidence table"
"counterexample search" -> "evidence table"
"evidence table" -> "match workload"
"match workload" -> "group by origin"
"group by origin" -> "range and gaps"
```

## Worked example

The synthetic corpus records median read latency in milliseconds. Two pages quote study A. Study B uses a cold cache, while study C supplies a slower warm result. The brief asks only for warm-cache reads. Use two local search functions and a deterministic merge to expose both the duplicate and the disagreement.

## Implementation

Save as `multi-research.py` and run `python multi-research.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass
from collections import defaultdict

@dataclass(frozen=True)
class Row:
    page: str
    origin: str
    condition: str
    ms: int

corpus = [Row("paper","A","warm",12), Row("review","A","warm",12),
          Row("appendix","B","cold",80), Row("replica","C","warm",19)]

def search(predicate):
    return [row for row in corpus if predicate(row)]

def merge(batches, condition):
    values = defaultdict(set)
    pages = defaultdict(set)
    for batch in batches:
        for row in batch:
            if row.condition == condition:
                values[row.origin].add(row.ms)
                pages[row.origin].add(row.page)
    if any(len(v) != 1 for v in values.values()):
        return "inspect attribution", []
    evidence = [(o, min(values[o]), sorted(pages[o])) for o in sorted(values)]
    if len(evidence) < 2:
        return "insufficient origins", evidence
    times = [r[1] for r in evidence]
    return (min(times), max(times)), evidence

primary = search(lambda r: r.page != "review")
followup = search(lambda r: r.ms >= 19 or r.page == "review")
result = merge([primary, followup], "warm")
assert result == merge([followup, primary], "warm")
assert result[0] == (12, 19) and len(result[1]) == 2
print(result)
print(merge([primary, followup], "cold")[0])
bad = [Row("correction","A","warm",21)]
assert merge([primary, bad], "warm")[0] == "inspect attribution"
```

```text
((12, 19), [('A', 12, ['paper', 'review']), ('C', 19, ['replica'])])
insufficient origins
```

## Reading the result

The warm answer spans 12 to 19 milliseconds across two origins. The cold answer has only one independent study. A correction attributed to A triggers an attribution review because the reducer cannot tell whether the primary report changed or the secondary page misquoted it.

This is an observed range, with no statistical confidence guarantee. Before generalizing, compare hardware, methodology and sample variation. Origin here is manually curated. A production pipeline can propose matches from persistent publication identifiers and retain uncertain pairs for an editor. Sorting produces stable evidence order even if workers finish unpredictably.

## Interview questions

### Why avoid averaging all retrieved pages?

An often-syndicated result would receive disproportionate weight. Even an origin-level mean needs compatible measurement conditions and an explicit weighting choice.

### What if workers use the same search engine?

Their failures can be correlated. Vary the source collections and measure which unique primary evidence each route contributes.

### How should citations appear in the final answer?

Attach each number to the primary report and the applicable condition. Keep unresolved differences visible and avoid extending claims to unmeasured workloads.

## Revision

Partition research by evidence needs, reconcile origins and conditions, and report both support and missing coverage.
