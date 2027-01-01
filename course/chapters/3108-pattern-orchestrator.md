{"id": "pattern-orchestrator", "p": "ai", "g": "Agentic AI", "title": "Orchestrator-worker", "level": "Advanced", "tags": ["Create workers from the structure of an incoming task", "Patterns"], "prerequisites": "Task decomposition, asynchronous workers and validation", "related": ["pattern-parallel", "pattern-plan", "agent-architecture"], "sources": {"Anthropic · Building effective agents": "https://www.anthropic.com/engineering/building-effective-agents", "LangGraph · Workflows and agents": "https://docs.langchain.com/oss/python/langgraph/workflows-agents", "LangChain · Subagents": "https://docs.langchain.com/oss/python/langchain/multi-agent/subagents"}, "date": "2027-01-01", "module": "Patterns"}

## Create workers from the structure of an incoming task

A student uploads a notebook with a different number of sections each week. One notebook contains two headings. Another contains a dozen nested subsections. A fixed pipeline with a worker for every possible subject would leave many workers idle and still miss new subjects. An orchestrator can inspect the input, create a bounded set of jobs and combine the returned evidence.

An orchestrator decides what work exists. Each worker receives a narrow assignment and returns a result under a stable job ID. A synthesis step verifies coverage and builds the final artifact. Dynamic decomposition is helpful when the shape of the task depends on the input. If the jobs are known ahead of time, a static parallel workflow is often easier to test.

## Verify the partition before the output

Decide what constitutes one unit of work. In this example a heading starts a section, and the following nonempty lines are its facts. Assign an ordinal even when two headings have the same name. Using the heading text as the only key would cause the later section to replace the earlier one.

Bound both the number of jobs and the number executing at once. A concurrency limit alone still permits an enormous queue. The orchestrator should also preserve the original ordering, reject duplicate results and tell the reader which portions lack evidence.

```dot
"Notebook headings" -> "Orchestrator"
"Orchestrator" -> "Section job 1"
"Orchestrator" -> "Section job 2"
"Orchestrator" -> "Section job N"
"Section job 1" -> "Check coverage"
"Section job 2" -> "Check coverage"
"Section job N" -> "Check coverage"
"Check coverage" -> "Ordered digest"
```

## Worked example

Build an extractive digest from a short Markdown notebook. Each worker selects the first nonempty line in its assigned section. Repeated headings should remain distinct. The coordinator checks that every returned line belongs to its claimed section before assembling a digest in source order.

## Implementation

Save as `pattern-orchestrator.py` and run `python pattern-orchestrator.py` with Python 3.11 or newer.

```python
import asyncio
from dataclasses import dataclass

@dataclass(frozen=True)
class Job:
    key: int
    title: str
    lines: tuple

def decompose(text, maximum=8):
    parts = []
    for line in text.splitlines():
        if line.startswith("## "):
            if len(parts) >= maximum:
                raise ValueError("too many sections")
            parts.append((line[3:].strip(), []))
        elif line.strip() and parts:
            parts[-1][1].append(line.strip())
    if not parts or any(not title or not lines for title, lines in parts):
        raise ValueError("empty section")
    return [Job(i, title, tuple(lines)) for i, (title, lines) in enumerate(parts)]

async def worker(job, slots):
    async with slots:
        await asyncio.sleep(0)
        return job.key, job.lines[0]

def combine(jobs, replies):
    quotes = dict(replies)
    if len(quotes) != len(replies) or set(quotes) != {j.key for j in jobs}:
        raise ValueError("incomplete or duplicate results")
    output = []
    for job in jobs:
        quote = quotes[job.key]
        if quote not in job.lines:
            raise ValueError("wrong evidence")
        output.append(f"{job.key+1}. {job.title}: {quote}")
    return "\n".join(output)

async def run(text):
    jobs = decompose(text)
    slots = asyncio.Semaphore(2)
    replies = await asyncio.gather(*(worker(j, slots) for j in jobs))
    return combine(jobs, list(reversed(replies)))

text = "## Graphs\nVisit vertices.\nCheck edges.\n## Trees\nFind root.\n## Graphs\nMark cycles."
print(asyncio.run(run(text)))
jobs = decompose(text)
try:
    combine(jobs, [(0, "Visit vertices."), (0, "Visit vertices.")])
except ValueError as err:
    print(err)
assert len(decompose("## A\nOne fact.")) == 1
```

```text
1. Graphs: Visit vertices.
2. Trees: Find root.
3. Graphs: Mark cycles.
incomplete or duplicate results
```

## Reading the result

Three headings create three jobs. The semaphore permits at most two to hold a worker slot concurrently. Reversing the result list simulates a different delivery order, but the join reconstructs the input order from job IDs. Both Graphs sections survive. The duplicate fixture fails even though its quoted text is genuine.

The simple parser ignores preamble text and supports only one heading level. A real document parser should define how nested headings, code blocks and introductory paragraphs participate. Workers can use a model to nominate a representative sentence, while the coordinator checks the source span. Checking membership alone does not prove that the chosen quote is a good summary.

## Plan for scale

For N input lines, decomposition visits each line once. Worker cost depends on section length. A single oversized section can dominate completion time even with many slots. Split large sections at meaningful boundaries and charge the total number of worker tokens to a shared budget.

## Interview questions

### Why separate job IDs from titles?

Titles can repeat or change during editing. A job ID tied to a document revision identifies exactly which partition produced a result.

### Should a failed worker invalidate the whole digest?

A completeness requirement makes that necessary. If partial coverage is allowed, display the missing section explicitly and keep the remaining evidence.

### How can an orchestrator avoid redundant work?

Use disjoint source ranges, deduplicate equivalent jobs and reuse verified outputs only when the source revision and instructions are unchanged.

## Revision

Decompose the actual input, cap the work created and running, and verify identity, coverage and evidence before assembling the result.
