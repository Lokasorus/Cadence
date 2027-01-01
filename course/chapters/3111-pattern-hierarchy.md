{"id": "pattern-hierarchy", "p": "ai", "g": "Agentic AI", "title": "Hierarchy", "level": "Advanced", "tags": ["Delegate through several levels without multiplying the budget", "Patterns"], "prerequisites": "Recursive structures, delegation and resource accounting", "related": ["pattern-supervisor", "agent-autonomy", "agent-workflows"], "sources": {"LangChain · Multi-agent systems": "https://docs.langchain.com/oss/python/langchain/multi-agent", "LangChain · Subagents": "https://docs.langchain.com/oss/python/langchain/multi-agent/subagents", "Anthropic · Building effective agents": "https://www.anthropic.com/engineering/building-effective-agents"}, "date": "2027-01-01", "module": "Patterns"}

## Delegate through several levels without multiplying the budget

A course audit covers several subjects. Each subject contains modules, and each module contains lessons. Asking one coordinator to inspect hundreds of individual reports can overwhelm its working context. A hierarchy gives a subject lead responsibility for a subtree and returns a compact summary to the course coordinator.

The hierarchy defines who can delegate and how information travels upward. It does not automatically reduce total work. Giving every child the parent's entire budget can multiply the number of calls at every level. Allocate a shared pool or explicit sub-budgets. Ask each lead to report coverage, unresolved items and the evidence behind its totals.

## Aggregate counts before percentages

Consider a module with one completed lesson out of one and another with one completed out of three. Averaging the two percentages gives about 67 percent. Across the actual four lessons there are two completions, or 50 percent. A reliable summary carries the numerator and denominator so each parent can aggregate the underlying counts.

Decide whether the structure really is a tree. A shared lesson referenced by two modules can be counted twice unless the coordinator deduplicates stable IDs. A cycle can produce unbounded recursion. The following program requires a strict tree, rejects repeated nodes and enforces a maximum delegation depth.

```dot
"Course coordinator" -> "AI lead"
"Course coordinator" -> "Design lead"
"AI lead" -> "One lesson audit"
"Design lead" -> "Three lesson audits"
"One lesson audit" -> "Combine counts"
"Three lesson audits" -> "Combine counts"
```

## Worked example

The course contains two subject leads and four leaf lessons. A budget unit pays for inspecting one leaf. Internal aggregation is free in this teaching model. Run the full audit, then restrict it to three inspections and observe how the unanswered portion remains visible.

## Implementation

Save as `pattern-hierarchy.py` and run `python pattern-hierarchy.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Summary:
    completed: int
    checked: int
    unknown: tuple

groups = {"course": ["AI", "design"], "AI": ["vectors"],
          "design": ["queues", "caches", "indexes"]}
results = {"vectors": True, "queues": True, "caches": False, "indexes": False}

def audit(root, tree, budget, depth_limit=4):
    seen = set()

    def visit(node, depth):
        nonlocal budget
        if depth > depth_limit or node in seen:
            raise ValueError("invalid hierarchy")
        seen.add(node)
        if node not in tree:
            if budget <= 0 or node not in results:
                return Summary(0, 0, (node,))
            budget -= 1
            return Summary(int(results[node]), 1, ())
        children = [visit(child, depth+1) for child in tree[node]]
        return Summary(sum(s.completed for s in children),
                       sum(s.checked for s in children),
                       tuple(k for s in children for k in s.unknown))

    return visit(root, 0)

full = audit("course", groups, 4)
print(full)
print(audit("course", groups, 3))
assert full.completed / full.checked == 0.5
assert audit("course", groups, 0).checked == 0
try:
    audit("course", dict(groups, AI=["course"]), 5)
except ValueError as error:
    print(error)
```

```text
Summary(completed=2, checked=4, unknown=())
Summary(completed=2, checked=3, unknown=('indexes',))
invalid hierarchy
```

## Reading the result

The first lead reports one of one. The second reports one of three. The coordinator sums both components and obtains two of four. In the restricted run it knows that two of the three inspected lessons are complete and one lesson remains unexamined. Describing the whole course as two-thirds complete would silently remove the missing lesson from the denominator.

The shared budget is held by the outer function, so sibling calls see what earlier calls consumed. The depth-first traversal gives earlier subjects priority. A fairer policy could reserve one inspection per subject, then distribute remaining units by size or uncertainty. Parallel workers would need a coordinated counter or preallocated quotas.

## Assess coordination overhead

A valid tree with N nodes requires N visits. Passing unresolved identifiers up many levels can copy the same data repeatedly. For deep hierarchies store evidence once and pass references or compact counts, with a separate way to inspect the unresolved records. Include the cost of lead summaries when those summaries require model calls.

## Interview questions

### What is lost when each manager sends only a percentage?

The parent cannot reconstruct group size, missing coverage or the true combined ratio. Return counts and explicit unknowns.

### How should a shared prerequisite be handled?

Decide whether the metric counts unique lessons or placements in modules. Deduplicate by lesson ID for the first metric, and document repeated placements for the second.

### When is a hierarchy excessive?

A small flat task with few workers may gain little from additional summary steps. Measure context reduction against new latency and the risk of omitted evidence.

## Revision

Use explicit parent-child scope, account for resources across all levels and aggregate underlying counts. Preserve enough evidence to audit what each summary leaves out.
