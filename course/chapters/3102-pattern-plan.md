{"id": "pattern-plan", "p": "ai", "g": "Agentic AI", "title": "Plan and execute", "level": "Intermediate", "tags": ["Separate drafting a plan from executing its steps", "Patterns"], "prerequisites": "Planning, directed graphs and execution budgets", "related": ["agent-planning", "agent-workflows", "pattern-react"], "sources": {"Wang et al. · Plan-and-Solve prompting": "https://arxiv.org/abs/2305.04091", "LangGraph · Workflows and agents": "https://docs.langchain.com/oss/python/langgraph/workflows-agents", "Anthropic · Building effective agents": "https://www.anthropic.com/engineering/building-effective-agents"}, "date": "2027-01-01", "module": "Patterns"}

## Separate drafting a plan from executing its steps

A student asks for a study digest that combines a reading list, notes and a summary of unfinished work. The rough steps are predictable enough to inspect before starting. A planner can produce a small dependency graph. A separate executor can validate that graph and run it against the actual notebook.

The separation is useful when planning requires broad context and individual steps have narrow contracts. A plan gives a reviewer a chance to catch unnecessary operations, missing prerequisites and expensive branches. The executor can use simpler functions for each step. The cost is that a plan written before the first observation can become obsolete.

## Treat the plan as data

Give every step a stable ID, an allowed operation and a list of input step IDs. Check uniqueness, known references, operation arity and acyclicity before execution. Arity is the number of inputs a function expects. A valid graph can still be semantically wrong, so verify required output types and the intended goal as well.

When one operation fails, preserve useful completed results. If the replacement plan changes the meaning of a step, a cached value under the old step name may be unsafe. Key reusable results by operation, input identity and revision. This exercise reuses a single successful source read within an explicitly fixed snapshot.

```dot
"Goal" -> "Draft step graph"
"Draft step graph" -> "Validate entire plan"
"Validate entire plan" -> "Execute ready steps"
"Execute ready steps" -> "Missing optional notes"
"Missing optional notes" -> "Revise remaining plan"
"Revise remaining plan" -> "Labeled partial digest"
```

## Worked example

The plan requests a list of lessons and optional notes, then combines them. The note service is unavailable. The learner has allowed a digest based on titles alone if the notes cannot be read. Replace the failed branch with a labeled fallback and reuse the completed list. A malformed plan should fail validation before making another read.

## Implementation

Save as `pattern-plan.py` and run `python pattern-plan.py` with Python 3.11 or newer.

```python
from graphlib import TopologicalSorter, CycleError

calls = []

def titles():
    calls.append("titles")
    return ("Trees", "Graphs")

def notes():
    calls.append("notes")
    raise ConnectionError("notes unavailable")

registry = {
    "titles": (0, titles),
    "notes": (0, notes),
    "full": (2, lambda items, comments: (items, comments)),
    "partial": (1, lambda items: "Titles only: " + ", ".join(items))
}

def validate(plan):
    by_id = {key: (op, parents) for key, op, parents in plan}
    if len(by_id) != len(plan) or "result" not in by_id:
        raise ValueError("step IDs")
    for op, parents in by_id.values():
        if op not in registry or len(parents) != registry[op][0]:
            raise ValueError("operation")
        if not set(parents) <= by_id.keys():
            raise ValueError("missing input")
    order = list(TopologicalSorter({k: p for k, (_, p) in by_id.items()}).static_order())
    return by_id, order

def execute(plan, snapshot, cache):
    steps, order = validate(plan)
    values = {}
    for key in order:
        op, parents = steps[key]
        if op == "titles" and snapshot in cache:
            values[key] = cache[snapshot]
            continue
        values[key] = registry[op][1](*(values[p] for p in parents))
        if op == "titles":
            cache[snapshot] = values[key]
    return values["result"]

initial = [("t", "titles", ()), ("n", "notes", ()), ("result", "full", ("t", "n"))]
alternative = [initial[0], ("result", "partial", ("t",))]
cache = {}
try:
    print(execute(initial, "v7", cache))
except ConnectionError:
    print(execute(alternative, "v7", cache))
print(calls)
try:
    execute([("result", "partial", ("result",))], "v7", cache)
except CycleError:
    print("cyclic plan refused")
assert calls == ["titles", "notes"]
```

```text
Titles only: Trees, Graphs
['titles', 'notes']
cyclic plan refused
```

## Reading the result

The first execution validates both source nodes and the two-input combination. Titles completes and populates the snapshot cache. The notes read fails. The revised plan reuses the first result and produces a visibly partial answer. The cyclic example fails while computing the complete ordering, before dispatching any step.

The fixture contains only one possible connection failure. A service with multiple dependencies should preserve the failed step's identity and verify that the missing source is optional. The validation shown checks structural properties. A richer planner must also check data types, exclude unrelated steps, apply operation permissions and bound the overall plan size.

## Choose a replanning policy

Reserve replanning for material changes to the task or evidence. Repeatedly discarding valid work can dominate runtime. Track the fraction of plans completed without revision, the number of reused outputs and whether the final result still meets the user's stated minimum requirements.

## Interview questions

### Why validate the entire order before executing a source read?

A cycle can be hidden in a later branch. Early validation prevents work on a structurally impossible plan and makes failures easier to explain.

### Is a cached step ID enough for reuse?

The same name can describe a different operation or source revision. Compare the effective inputs and scope, and invalidate downstream results when a dependency changes.

### When should the assistant stop instead of producing a partial result?

If the missing source is required for correctness or the user has not accepted reduced coverage, state what is unavailable and preserve completed work.

## Revision

Represent plans as checkable records, validate dependencies and limit replanning. Reuse results only under stable inputs and label any authorized reduction in scope.
