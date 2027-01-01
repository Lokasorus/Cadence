{"id": "agentprod-limits", "p": "ai", "g": "Agentic AI", "title": "Iteration limits", "level": "Advanced", "tags": ["Stop before the next iteration can overrun its allowance", "Production"], "prerequisites": "Control loops and deadline budgets", "related": ["agent-loop", "lg-cycles", "agentprod-cost"], "sources": {"OpenAI Agents SDK · Running agents": "https://openai.github.io/openai-agents-python/running_agents/", "LangGraph · Graph recursion limits": "https://docs.langchain.com/oss/python/langgraph/errors/GRAPH_RECURSION_LIMIT", "Python · Coroutines and tasks": "https://docs.python.org/3/library/asyncio-task.html"}, "date": "2027-01-01", "module": "Production"}

## Stop before the next iteration can overrun its allowance

A planning agent can alternate between short model responses and slow tool calls. A five-turn cap limits model invocations but may allow dozens of tools if a response contains a batch. Counting tools alone leaves a planner free to spend time reconsidering the same decision. Limit each scarce resource independently.

Define one iteration as one planner decision. Count every proposed tool invocation that is actually admitted, including retries. Track a run deadline with a monotonic clock and propagate the remaining time into each operation. Check admission before work starts. A check performed after the operation can report an overrun but cannot prevent it.

## Decide what a boundary means

If the final permitted decision is a valid answer, accept it. If it requests more work than the remaining allowance, stop with a structured reason. A batch of independent reads can sometimes be shortened, but a batch whose meaning depends on all members should be admitted as a unit or declined.

Reserve capacity for a final response when the product promises one. If no reserve exists, return the verified observations and an explicit incomplete status. Never ask an exhausted model for an unmetered summary.

```dot
"turn available" -> "planner"
"planner" -> "final answer" [label="done"]
"planner" -> "admit batch"
"admit batch" -> "record time and calls"
"record time and calls" -> "turn available"
"admit batch" -> "stop with reason"
```

## Worked example

The exercise uses an exact virtual clock. Each planner decision costs one tick. Each batch lists the durations of sequential reads. A final decision is represented by an empty batch. The same plan is replayed under different limits to isolate the first binding constraint.

## Implementation

Save as `agentprod-limits.py` and run `python agentprod-limits.py` with Python 3.11 or newer.

```python
def run(plan, turns, calls, ticks):
    used = elapsed = 0
    for i, batch in enumerate(plan):
        if i >= turns:
            return "turns", used, elapsed
        if elapsed + 1 > ticks:
            return "deadline", used, elapsed
        elapsed += 1
        if not batch:
            return "done", used, elapsed
        if any(t < 0 for t in batch):
            raise ValueError("invalid duration")
        if used + len(batch) > calls:
            return "calls", used, elapsed
        duration = sum(batch)
        if elapsed + duration > ticks:
            return "deadline", used, elapsed
        used += len(batch)
        elapsed += duration
    return "no final answer", used, elapsed

plan = [[2,3], [1], []]
cases = [((3,3,9), ("done",3,9)),
         ((2,3,9), ("turns",3,8)),
         ((3,1,9), ("calls",0,1)),
         ((3,3,7), ("deadline",2,7)),
         ((0,0,0), ("turns",0,0))]
for limits, expected in cases:
    result = run(plan, *limits)
    assert result == expected
    print(result)
```

```text
('done', 3, 9)
('turns', 3, 8)
('calls', 0, 1)
('deadline', 2, 7)
('turns', 0, 0)
```

## Reading the result

The successful run spends three ticks on decisions and six on reads. Two permitted turns cover all tools but leave no decision to finish. A one-call allowance rejects the first pair as a whole. At seven ticks the second planning decision fits exactly but its read does not.

The virtual clock assumes known costs. Actual latency is uncertain, so enforce deadlines during execution using cancellable calls, server timeouts and reconciliation for unfinished effects. Parallel reads require a wall-time bound on the whole batch while each still consumes a call. Keep an independent cap on output tokens and accumulated cost.

## Interview questions

### Why keep the controller's limit outside the prompt?

The planner can misunderstand or ignore a textual reminder. The controller has the authoritative counters and controls dispatch.

### Can an individual tool use its own retries?

Yes if those attempts draw from the shared allowance. Otherwise nested retries can multiply actual work beyond the stated limit.

### How can you tune the caps?

Examine the distribution of successful trajectories, investigate unusually long runs and compare incremental completion against extra cost and tail latency.

## Revision

Define the units precisely. Admit only work that fits, accept a valid last-turn answer and return a truthful stop reason.
