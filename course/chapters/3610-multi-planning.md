{"id": "multi-planning", "p": "ai", "g": "Agentic AI", "title": "Planning", "level": "Advanced", "tags": ["Merge specialist plans into a feasible dependency graph", "Multi-agent"], "prerequisites": "Dependency graphs and resource scheduling", "related": ["multi-distribution", "multi-coordination", "pattern-plan"], "sources": {"Python · Topological sorting with graphlib": "https://docs.python.org/3/library/graphlib.html", "Wang et al. · Plan-and-Solve prompting": "https://arxiv.org/abs/2305.04091", "Anthropic · Building a multi-agent research system": "https://www.anthropic.com/engineering/multi-agent-research-system"}, "date": "2027-01-01", "module": "Multi-agent"}

## Merge specialist plans into a feasible dependency graph

A report writer wants to start drafting as soon as a data specialist retrieves measurements. A reviewer wants the experimental setup checked before any draft uses those numbers. The combined plan must express both constraints. Concatenating the workers' lists can serialize independent work or miss a prerequisite.

Represent a task as a unique ID and the set of task outputs it needs. A directed edge from a prerequisite to its consumer means the consumer cannot begin until that output is accepted. Collect all task definitions, resolve references and reject cycles before dispatch. A cycle can arise even when each worker's local plan appears sensible.

## Estimate the critical path

With enough workers and fixed durations, the earliest start is the maximum finish time among predecessors. Add the task's own duration to obtain its earliest finish. The largest finish is a lower bound on elapsed time under finite capacity. Shortening a task outside every critical path may have no effect on overall latency.

A planning wave and an execution barrier differ. A scheduler can start a successor as soon as its own prerequisites finish. Waiting for every unrelated task in a wave can create idle time.

```dot
"retrieve 4" -> "verify 3"
"retrieve 4" -> "chart 5"
"verify 3" -> "write 2"
"chart 5" -> "write 2"
"write 2" -> "review 1"
```

## Worked example

The retrieval team estimates four minutes. After retrieval, verification needs three minutes and chart preparation needs five. Writing depends on both, followed by review. Python's topological sorter supplies a legal order. A separate finish table computes ideal timing without sleeping or calling external workers.

## Implementation

Save as `multi-planning.py` and run `python multi-planning.py` with Python 3.11 or newer.

```python
from graphlib import TopologicalSorter, CycleError

def schedule(definitions):
    graph, cost = {}, {}
    for name, minutes, parents in definitions:
        if name in graph or minutes <= 0:
            raise ValueError("bad task")
        graph[name], cost[name] = set(parents), minutes
    missing = set().union(*graph.values()) - graph.keys()
    if missing:
        raise ValueError("unknown prerequisite")
    finish, path = {}, {}
    for name in TopologicalSorter(graph).static_order():
        last = max(graph[name], key=lambda p: (finish[p], p), default=None)
        finish[name] = finish.get(last, 0) + cost[name]
        path[name] = path.get(last, []) + [name]
    if not finish:
        return 0, []
    final = max(finish, key=lambda n: (finish[n], n))
    return finish[final], path[final]

jobs = [("retrieve",4,[]), ("verify",3,["retrieve"]),
        ("chart",5,["retrieve"]), ("write",2,["verify","chart"]),
        ("review",1,["write"])]
result = schedule(jobs)
assert result == (12, ["retrieve", "chart", "write", "review"])
print(result)
for bad in [[("a",1,["b"])], [("a",1,["b"]),("b",2,["a"])]]:
    try:
        schedule(bad)
    except (ValueError, CycleError) as e:
        print(type(e).__name__)
    else:
        raise AssertionError()
```

```text
(12, ['retrieve', 'chart', 'write', 'review'])
ValueError
CycleError
```

## Reading the result

Verification can finish at minute seven. Charting finishes at nine, so writing begins at nine and review finishes at twelve. Reducing verification to one minute still leaves writing blocked by the chart. A single shared worker would need all fifteen minutes.

Graph traversal is linear in vertices and edges. Copying entire paths at each step can add quadratic storage on a long chain. Store a single predecessor pointer and reconstruct the winning path backward to keep storage linear. Actual dispatch should additionally check remaining budget, qualified capacity and acceptance of each dependency.

## Interview questions

### Why validate missing references separately?

A graph library may treat an undeclared predecessor as a legitimate source vertex. The scheduling system has no owner or duration for it.

### What if workers genuinely need repeated feedback?

Model bounded rounds explicitly or wrap revision in a task with a stopping rule. An unqualified cycle cannot be executed as a finite dependency plan.

### Can a completed task be reused after replanning?

Reuse it only when the input versions, policies and acceptance criteria still match. Invalidate affected descendants if an upstream artifact changes.

## Revision

Validate the combined graph before dispatch. Use the critical path to prioritize improvements and account separately for scarce resources.
