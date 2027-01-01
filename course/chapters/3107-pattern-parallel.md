{"id": "pattern-parallel", "p": "ai", "g": "Agentic AI", "title": "Parallelization", "level": "Intermediate", "tags": ["Run independent checks and combine their evidence", "Patterns"], "prerequisites": "Asynchronous tasks, independent work and aggregation", "related": ["parallel-tools", "tool-timeouts", "agent-workflows"], "sources": {"Anthropic · Building effective agents": "https://www.anthropic.com/engineering/building-effective-agents", "LangGraph · Workflows and agents": "https://docs.langchain.com/oss/python/langgraph/workflows-agents", "Python · Coroutines and tasks": "https://docs.python.org/3/library/asyncio-task.html"}, "date": "2027-01-01", "module": "Patterns"}

## Run independent checks and combine their evidence

A generated study card contains a definition, a source citation and a worked calculation. A reviewer can verify the source while another checks the arithmetic. A third can inspect the formatting. None requires the others' results. Running them concurrently can shorten the time before a learner sees a reviewed answer.

Parallelization has two common forms. Sectioning divides a task into different independent responsibilities. Voting asks several evaluators to address the same question, then aggregates their judgments. A majority vote makes little sense for the three distinct checks above. A missing source cannot be compensated for by correct arithmetic and attractive formatting.

## Decide how results combine

Define required and optional checks before dispatch. A failed required check can demand revision. An unavailable required check may instead require review because there is no evidence of an error. An optional style warning can accompany an otherwise verified result. Distinguish a negative verdict from a checker that never returned.

Use an immutable snapshot of the draft. If one reviewer edits the answer while others evaluate it, the aggregate may combine evidence from different versions. The join step should retain each check's identity and use a deterministic priority rule when several outcomes apply.

```dot
"One card revision" -> "Source check"
"One card revision" -> "Arithmetic check"
"One card revision" -> "Style check"
"Source check" -> "Combine by role"
"Arithmetic check" -> "Combine by role"
"Style check" -> "Combine by role"
"Combine by role" -> "Publish, review or revise"
```

## Worked example

Run three coroutines using a task group. A simulated source service can be unavailable. An arithmetic check compares a product with the reported value, and the style check recommends a shorter title. The controller preserves the request order when collecting results even though the operations can finish in any order.

## Implementation

Save as `pattern-parallel.py` and run `python pattern-parallel.py` with Python 3.11 or newer.

```python
import asyncio
from dataclasses import dataclass, replace

@dataclass(frozen=True)
class Card:
    title: str
    source: str
    factors: tuple
    answer: int

async def source(card):
    await asyncio.sleep(0)
    if card.source == "offline":
        raise ConnectionError()
    return card.source in {"lesson-7"}

async def arithmetic(card):
    a, b = card.factors
    return a*b == card.answer

async def style(card):
    return len(card.title) <= 24

async def check(fn, card):
    try:
        return "pass" if await fn(card) else "fail"
    except ConnectionError:
        return "unknown"

async def review(card):
    checks = {"source": source, "arithmetic": arithmetic, "style": style}
    async with asyncio.TaskGroup() as group:
        jobs = {name: group.create_task(check(fn, card)) for name, fn in checks.items()}
    results = {name: task.result() for name, task in jobs.items()}
    required = [results["source"], results["arithmetic"]]
    if "fail" in required:
        decision = "revise"
    elif "unknown" in required:
        decision = "review"
    else:
        decision = "publish"
    return decision, results

async def main():
    base = Card("A very long multiplication heading", "lesson-7", (6, 7), 42)
    for card in [base, replace(base, answer=41), replace(base, source="offline")]:
        print(await review(card))
    mixed = replace(base, source="offline", answer=0)
    assert (await review(mixed))[0] == "revise"

asyncio.run(main())
```

```text
('publish', {'source': 'pass', 'arithmetic': 'pass', 'style': 'fail'})
('revise', {'source': 'pass', 'arithmetic': 'fail', 'style': 'fail'})
('review', {'source': 'unknown', 'arithmetic': 'pass', 'style': 'fail'})
```

## Reading the result

The first card has a style warning but passes both required checks. The second has a demonstrable arithmetic error. The third has a missing verdict and needs review. In the mixed case a known arithmetic error is sufficient to request revision even though the source check could not finish.

The source fixture checks only that an identifier is known. A real citation check would verify the relevant claim against the actual passage. The short coroutines demonstrate scheduling and aggregation, and provide no speed benchmark. A task group cancels sibling tasks on an unexpected unhandled failure. Here a known connection problem becomes an explicit verdict.

## Estimate latency and cost

With sufficient resources, independent operations taking 100, 300 and 200 milliseconds can finish near 300 milliseconds plus scheduling and joining overhead. Sequential execution would take roughly 600. Total service work is still 600 milliseconds. Limit concurrency across users to avoid queueing delays and budget each optional check.

## Interview questions

### Why can majority voting be misleading?

Different checks protect different requirements, and repeated model judgments can share the same bias. Choose aggregation rules based on the evidence each vote supplies.

### When should the controller stop early?

If a required failure makes publication impossible and no other diagnostics are needed, it may cancel remaining work. Ensure that tasks release their resources.

### What is the effect of a slow optional checker?

A join that waits for every result still inherits its latency. Give optional work a separate deadline or deliver its feedback later when the product permits.

## Revision

Parallelize independent evidence collection on one revision. Preserve the role and outcome of each check, then apply a deliberate rule for missing results and failures.
