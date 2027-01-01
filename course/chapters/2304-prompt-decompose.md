{"id": "prompt-decompose", "p": "ai", "g": "Generative AI", "title": "Task decomposition", "level": "Intermediate", "tags": ["Split a planning request into independently checkable decisions", "Prompting"], "prerequisites": "Prompt contracts, dependencies and validation", "related": ["llm-reasoning", "prompt-zero", "llm-structured"], "sources": {"Zhou et al. · Least-to-most prompting": "https://arxiv.org/abs/2205.10625", "Anthropic · Building effective AI agents": "https://www.anthropic.com/engineering/building-effective-agents"}, "date": "2027-01-01", "module": "Prompting"}

## Split a planning request into independently checkable decisions

A student asks for a two-evening plan that covers prerequisites, fits around classes and favors weak topics. A single response can look reasonable while scheduling a topic before its prerequisite or exceeding one evening's budget. Decomposition makes those errors visible by separating interpretation, dependency resolution, allocation and verification.

Least-to-most prompting asks for simpler subproblems and uses their solutions when addressing dependent ones. A software implementation can make the intermediate results explicit. Ask a model to extract topic names and constraints from unstructured notes. Use deterministic code for duration sums and graph ordering. Ask for a concise explanation only after a schedule passes validation.

## Define stage contracts

The extraction stage must return known topic IDs, positive durations and named prerequisites. Unknown topics require clarification. A scheduling stage consumes those checked records and returns a day for each task. An independent validator recomputes feasibility from the original records rather than trusting the schedule's own summary.

A decomposition introduces costs. A mistaken duration can propagate through every later step. Extra model calls add latency. For independent steps with success probabilities 0.95, 0.90 and 0.95, requiring all three succeeds about 81.2 percent of the time. Actual errors can be correlated. Measure end-to-end quality alongside each stage.

```dot
"Study request" -> "Extract task records"
"Extract task records" -> "Resolve prerequisites"
"Resolve prerequisites" -> "Allocate evenings"
"Allocate evenings" -> "Recheck original rules"
"Recheck original rules" -> "Explain checked plan"
```

## Worked example

Use two evenings of 45 and 40 minutes. Arrays takes 20 minutes. Search requires Arrays and takes 25. Trees takes 35 and requires Search. Represent the interpreted records directly, then execute the scheduling and verification steps. Use a small exact backtracking search so an early greedy placement can be reconsidered.

## Implementation

Save as `prompt-decompose.py` and run `python prompt-decompose.py` with Python 3.11 or newer.

```python
from graphlib import TopologicalSorter, CycleError

tasks = {"Arrays": (20, []), "Search": (25, ["Arrays"]),
         "Trees": (35, ["Search"])}
limits = [45, 40]

def schedule(records, budgets):
    graph = {k: req for k, (_, req) in records.items()}
    if any(t <= 0 or not set(req) <= set(records) for t, req in records.values()):
        raise ValueError("invalid record")
    order = list(TopologicalSorter(graph).static_order())
    days, left = {}, budgets.copy()

    def place(i):
        if i == len(order):
            return days.copy()
        name = order[i]
        minutes, req = records[name]
        earliest = max((days[k] for k in req), default=0)
        for day in range(earliest, len(left)):
            if left[day] < minutes:
                continue
            days[name] = day
            left[day] -= minutes
            result = place(i + 1)
            left[day] += minutes
            del days[name]
            if result is not None:
                return result
        return None

    return place(0)

plan = schedule(tasks, limits)
assert plan is not None and set(plan) == set(tasks)
done = set()
for day, cap in enumerate(limits):
    names = [name for name in plan if plan[name] == day]
    assert sum(tasks[name][0] for name in names) <= cap
    for name in names:
        assert set(tasks[name][1]) <= done
        done.add(name)
    print(day+1, names)
assert done == set(tasks)
assert schedule(tasks, [30, 40]) is None
try:
    schedule({"X": (5, ["X"])}, limits)
except CycleError:
    print("cyclic prerequisite")
```

```text
1 ['Arrays', 'Search']
2 ['Trees']
cyclic prerequisite
```

## Reading the result

The topological order ensures every prerequisite is assigned before its dependent. Same-evening dependencies are allowed because the printed plan preserves insertion order within the evening. The recursive search restores both capacity and assignments when returning from a branch. The validator then walks the actual proposed execution order and verifies each dependency and budget.

This search can try up to D to the power N allocations for D days and N tasks before pruning. For large inputs use an appropriate constraint solver or an explicit heuristic with a reported feasibility check. The example has no preference weights, so it finds a feasible schedule without optimizing weak-topic priority. That would require an additional objective and a comparison of candidate plans.

## Interview questions

### When should a subtask become ordinary code?

Use code when a precise rule can be implemented and checked, especially for arithmetic, coverage and dependencies. Use language interpretation where wording is the hard part.

### Can the independent validator fix a wrong extraction?

It catches violations relative to the supplied records. A mistaken record can still pass. Retain evidence from the request and verify extracted constraints against it.

### What should happen when a prerequisite cycle appears?

Identify the inconsistent records and request a correction. Repeating the scheduling stage cannot turn a cyclic dependency graph into a valid strict order.

## Revision

Split the request by dependencies, define the intermediate objects and verify the final plan against original constraints. Distinguish feasibility from optimization.
