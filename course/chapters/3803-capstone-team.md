{"id": "capstone-team", "p": "ai", "g": "Agentic AI", "title": "Multi-agent research", "level": "Advanced", "tags": ["Build a research team with an independent evidence auditor", "Projects"], "prerequisites": "Async tasks, citations and independent verification", "related": ["multi-research", "multi-coordination", "multi-team-eval"], "sources": {"Anthropic · Building a multi-agent research system": "https://www.anthropic.com/engineering/multi-agent-research-system", "Python · Coroutines and tasks": "https://docs.python.org/3/library/asyncio-task.html", "Cemri et al. · Why do multi-agent LLM systems fail?": "https://arxiv.org/abs/2503.13657"}, "date": "2027-01-01", "module": "Projects"}

## Build a research team with an independent evidence auditor

A student wants to compare two search engines on latency and retrieval quality. One specialist understands performance tables. Another checks relevance measurements. A coordinator needs a comparison that uses the same dataset, units and query count. Combining the first numbers each worker finds can create a persuasive but invalid comparison.

Begin with a comparison contract. Every cell identifies an engine, metric, workload and source. The coordinator owns the complete grid of required cells. Specialists search independently and return candidate cells. A separate auditor verifies the candidates against immutable source rows before producing a report. This separation gives the system a clear place to reject fabricated numbers and incompatible workloads.

## Require evidence before choosing a winner

Latency is minimized while recall is maximized. Even when both engines have complete data, a single winner requires a preference or dominance rule. One engine dominates another when it is no worse on all required metrics and strictly better on at least one. Otherwise a tradeoff should remain visible.

Keep omissions in the output. If an engine has no compatible recall measurement, the coordinator cannot make a fully supported comparison. An agent can propose a follow-up experiment for the missing cell instead of guessing its value.

```dot
"coordinator" -> "latency worker"
"coordinator" -> "recall worker"
"latency worker" -> "source audit"
"recall worker" -> "source audit"
"source audit" -> "coverage check"
"coverage check" -> "compare or defer"
```

## Worked example

The fictional benchmark uses workload W and one hundred queries. One source contains an attractive recall score from a different workload. The auditor rejects that observation and a deliberately altered time value. The program then removes a required observation to verify that an incomplete grid cannot select a winner.

## Implementation

Save as `capstone-team.py` and run `python capstone-team.py` with Python 3.11 or newer.

```python
import asyncio
from dataclasses import dataclass, replace

@dataclass(frozen=True)
class Cell:
    engine: str
    metric: str
    value: int
    workload: str = "W"
    queries: int = 100

sources = {
    "p1":Cell("A","ms",28), "p2":Cell("B","ms",35),
    "p3":Cell("A","recall_pct",82), "p4":Cell("B","recall_pct",90),
    "p5":Cell("A","recall_pct",99,"other")
}
metrics = ("ms", "recall_pct")

async def collect(metric):
    await asyncio.sleep(0)
    return [(key, cell) for key,cell in sources.items() if cell.metric == metric]

def audit(rows):
    required = {(name,m) for name in "AB" for m in metrics}
    grid = {}
    for key, cell in rows:
        if sources.get(key) != cell or (cell.workload,cell.queries) != ("W",100):
            continue
        slot = cell.engine, cell.metric
        if slot not in required:
            continue
        if slot in grid and grid[slot][0] != cell.value:
            return "disputed", [slot]
        grid[slot] = cell.value, key
    if required - grid.keys():
        return "missing", sorted(required-grid.keys())
    def scores(name):
        return (-grid[name,"ms"][0], grid[name,"recall_pct"][0])
    a, b = scores("A"), scores("B")
    if a == b:
        verdict = "tie"
    elif all(x >= y for x,y in zip(a,b)):
        verdict = "A"
    elif all(x <= y for x,y in zip(a,b)):
        verdict = "B"
    else:
        verdict = "tradeoff"
    return verdict, sorted(grid.items())

async def main():
    batches = await asyncio.gather(*(collect(m) for m in metrics))
    rows = [item for batch in batches for item in batch]
    rows.append(("p1", replace(sources["p1"], value=1)))
    result = audit(rows)
    assert result[0] == "tradeoff" and len(result[1]) == 4
    print(result)
    missing = audit([r for r in rows if r[0] != "p4"])
    assert missing == ("missing", [("B","recall_pct")])
    print(missing)

asyncio.run(main())
```

```text
('tradeoff', [(('A', 'ms'), (28, 'p1')), (('A', 'recall_pct'), (82, 'p3')), (('B', 'ms'), (35, 'p2')), (('B', 'recall_pct'), (90, 'p4'))])
('missing', [('B', 'recall_pct')])
```

## Reading the result

A answers seven milliseconds faster while B gains eight percentage points of recall. Neither dominates. The source IDs let the reader inspect each accepted cell. Removing p4 leaves B's recall unresolved. Multiple workers agreeing on a modified p1 would still fail the independent source comparison.

The workers share a tiny local collection and yield to demonstrate asynchronous coordination. A single pass would be cheaper on this corpus. Parallel specialists become useful when sources are independent and retrieval is slow. Compare the team against a single-worker baseline on coverage, unsupported claims, elapsed time and total reads. Include partially unavailable sources and contradictory primary reports in the test set.

## Interview questions

### Why separate calibration of units from source verification?

A source may be quoted faithfully while its metric uses another unit or denominator. Require compatible measurement definitions before comparing values.

### What if a reviewer wants one recommendation?

Request a preference such as minimum recall followed by lowest latency. State the policy explicitly and recompute from the verified grid.

### Does this establish statistical significance?

No. The example compares point observations. A credible benchmark also needs uncertainty estimates and an appropriate paired or independent design.

## Revision

Assign research by evidence type, independently audit source cells and preserve tradeoffs until a preference justifies a choice.
