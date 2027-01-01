{"id": "multi-distribution", "p": "ai", "g": "Agentic AI", "title": "Distribution", "level": "Intermediate", "tags": ["Distribute uneven work across qualified specialists", "Multi-agent"], "prerequisites": "Priority ordering, independent tasks and latency", "related": ["multi-delegation", "pattern-parallel"], "sources": {"Anthropic · Building a multi-agent research system": "https://www.anthropic.com/engineering/multi-agent-research-system", "Python · Heap queues": "https://docs.python.org/3/library/heapq.html", "LangChain · Multi-agent systems": "https://docs.langchain.com/oss/python/langchain/multi-agent"}, "date": "2027-01-01", "module": "Multi-agent"}

## Distribute uneven work across qualified specialists

Suppose four sections of a survey need independent reviews. The first contains a short definition. The last contains a table that takes eight minutes to reconcile. Assigning the same number of sections to every reviewer can leave one reviewer idle while another works past the deadline.

Makespan is the elapsed time until the final required assignment finishes. It differs from total work, which adds all reviewers' active minutes. Parallelism can reduce makespan while leaving the sum unchanged. A shared rate limit, handoff overhead or duplicated context can also increase total work.

## Use an estimate as a scheduling hint

With identical reviewers and independent work, no schedule can beat either the largest indivisible task or the average workload per reviewer. Place the longest estimated tasks first and choose the eligible worker with the smallest projected completion time. This greedy rule tends to spread large tasks but cannot anticipate every future restriction.

Skills turn a balancing problem into a feasibility problem too. A fast free reviewer who cannot interpret SQL is irrelevant to a query review. Surface an unassignable task explicitly so the coordinator can change the plan.

```dot
"estimated minutes" -> "longest first"
"longest first" -> "qualified workers"
"qualified workers" -> "earliest finish" -> "update load"
"qualified workers" -> "unassigned" [label="none"]
```

## Worked example

Two reviewers share general reading skills. Only A handles SQL. The scheduler breaks equal loads by name, making the result reproducible. A translation job is included to show why a finish time for the assigned work alone can hide an incomplete plan.

## Implementation

Save as `multi-distribution.py` and run `python multi-distribution.py` with Python 3.11 or newer.

```python
def distribute(jobs, skills):
    load = dict.fromkeys(skills, 0)
    steps, missing = [], []
    for title, minutes, skill in sorted(jobs, key=lambda x: (-x[1], x[0])):
        if minutes <= 0:
            raise ValueError("duration must be positive")
        choices = [w for w in skills if skill in skills[w]]
        if not choices:
            missing.append(title)
            continue
        worker = min(choices, key=lambda w: (load[w] + minutes, w))
        start = load[worker]
        load[worker] += minutes
        steps.append((title, worker, start, load[worker]))
    return steps, load, missing

jobs = [("terms", 2, "read"), ("query", 8, "sql"),
        ("chart", 6, "read"), ("table", 4, "read"),
        ("localize", 1, "translate")]
skills = {"A":{"sql", "read"}, "B":{"read"}}
steps, loads, missing = distribute(jobs, skills)
assert missing == ["localize"]
assert sum(loads.values()) == 20 and max(loads.values()) == 10
assert distribute(jobs[::-1], skills)[0] == steps
for step in steps:
    print(*step)
print("unassigned", missing)
```

```text
query A 0 8
chart B 0 6
table B 6 10
terms A 8 10
unassigned ['localize']
```

## Reading the result

A takes the eight-minute query. B takes the chart and then the table because six minutes of assigned work is less than eight. The final two minutes go to A. The recognized workload totals twenty minutes and the result reaches the ten-minute lower bound. Completion of the whole survey is still blocked by translation.

Sorting n jobs costs O(n log n). Scanning w reviewers per job adds O(nw). A heap can reduce selection costs when reviewers are interchangeable. Overlapping skill pools need coordinated load updates. In a real agent system measure durations by tool and input size, revise estimates after completions and avoid moving active tasks without confirming their cancellation.

## Interview questions

### Why start the longest job early?

It is harder to fit a large indivisible task into the remaining gaps. Scheduling it last can leave every other worker waiting.

### Could this rule perform badly?

Yes. An early general task can occupy the only specialist needed by many later tasks. Reserve scarce capacity or prioritize work with fewer eligible reviewers.

### How does the plan change under dependencies?

Offer only ready jobs to the scheduler. Record completion before releasing successors and include the longest dependency path in the lower bound.

## Revision

Report elapsed time, total effort and coverage separately. Estimate task size, check eligibility and flag work that has no owner.
