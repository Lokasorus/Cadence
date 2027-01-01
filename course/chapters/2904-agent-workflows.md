{"id": "agent-workflows", "p": "ai", "g": "Agentic AI", "title": "Workflows", "level": "Intermediate", "tags": ["Represent a predictable task with explicit dependencies", "Foundations"], "prerequisites": "Directed graphs, dictionaries and error handling", "related": ["agent-vs-gen", "prompt-chain"], "sources": {"Python · Topological sorting with graphlib": "https://docs.python.org/3/library/graphlib.html", "LangGraph · Workflows and agents": "https://docs.langchain.com/oss/python/langgraph/workflows-agents", "Anthropic · Building effective agents": "https://www.anthropic.com/engineering/building-effective-agents"}, "date": "2027-01-01", "module": "Foundations"}

## Represent a predictable task with explicit dependencies

A study digest needs three inputs. It needs a list of completed topics, the learner's notes and a comparison between the two. The comparison cannot run before either read succeeds. Formatting depends on the comparison. A useful way to express this structure is a workflow in which each node performs one job and each edge describes a prerequisite.

A workflow may include a language model inside a step. For example, a summarizer might transform a reviewed list of facts into a short paragraph. The surrounding program still decides which step follows. When the dependencies are stable, this arrangement gives developers a concrete place to validate intermediate results and retry a failed operation.

## Compute the order from prerequisites

A directed acyclic graph has no path from a node back to itself. A topological ordering places every prerequisite before its consumers. Several valid orders may exist. A runner can collect the nodes whose dependencies are satisfied into a ready set. It marks a node complete only after receiving a usable output. Independent nodes can be scheduled together when resources permit.

A fixed graph is a poor fit if the essential task is to discover entirely new subtasks at runtime. It can still contain a bounded decision node for that part. Keep predictable preparation and validation steps explicit, and isolate the flexible portion so its cost and results can be measured.

```dot
"Completed topics" -> "Find missing notes"
"Note titles" -> "Find missing notes"
"Find missing notes" -> "Draft digest"
"Draft digest" -> "Check digest"
```

## Worked example

The learner has completed graphs and queues. Only graphs has a note. Compute which completed topics lack notes, generate a digest and validate its length. Run the workflow again with a cycle introduced by a mistaken edit. Validate dependencies before starting the first read.

## Implementation

Save as `agent-workflows.py` and run `python agent-workflows.py` with Python 3.11 or newer.

```python
from graphlib import TopologicalSorter, CycleError

deps = {
    "progress": (),
    "notes": (),
    "missing": ("progress", "notes"),
    "draft": ("missing",),
    "check": ("draft",)
}

def check(text):
    if len(text) > 80:
        raise ValueError("shorten digest")
    return text

jobs = {
    "progress": lambda: {"graphs", "queues"},
    "notes": lambda: {"graphs"},
    "missing": lambda done, notes: sorted(done - notes),
    "draft": lambda names: "Write notes for " + ", ".join(names) if names else "All covered",
    "check": check
}

def execute(graph, steps):
    if set(graph) != set(steps) or any(x not in graph for d in graph.values() for x in d):
        raise ValueError("unknown step")
    scheduler = TopologicalSorter(graph)
    scheduler.prepare()
    values, waves = {}, []
    while scheduler.is_active():
        ready = sorted(scheduler.get_ready())
        waves.append(ready)
        for task in ready:
            inputs = [values[parent] for parent in graph[task]]
            values[task] = steps[task](*inputs)
            scheduler.done(task)
    return values["check"], waves

text, order = execute(deps, jobs)
print(order)
print(text)
assert order[0] == ["notes", "progress"]
assert execute(deps, dict(jobs, notes=jobs["progress"]))[0] == "All covered"
try:
    execute(dict(deps, notes=("draft",)), jobs)
except CycleError:
    print("cycle before execution")
```

```text
[['notes', 'progress'], ['missing'], ['draft'], ['check']]
Write notes for queues
cycle before execution
```

## Reading the result

The first ready set contains two reads. Sorting makes the trace deterministic even though neither read depends on the other. The subtraction operation receives its inputs in the order declared by the dependency tuple. Alphabetical ordering of those arguments would reverse the intended meaning. The remaining three waves each contain one dependent step.

The modified graph makes notes depend on the draft, which depends indirectly on notes. Preparation detects the cycle before any job runs. A genuine revision loop needs an explicit stopping condition and a different representation, such as a state machine with a retry count.

## Execution trade-offs

Topological scheduling itself takes linear work in the number of nodes and edges. Sorting each ready batch adds ordering work. This runner executes each batch sequentially. An asynchronous runner could overlap the independent reads, reducing their combined latency toward the slower read when capacity is available. Persist expensive intermediate results with their input revisions to resume after failures without mixing snapshots.

## Interview questions

### What happens when one input read fails?

This runner propagates the error and never marks the step complete. Its dependents cannot run. A production runner could retry the failed read or explicitly produce a partial digest.

### Why distinguish a ready node from a completed node?

Readiness means its prerequisites are available. A node can still be waiting for resources, executing or validating output. Releasing its children early would expose missing data.

### Could a model decide the execution order?

It could propose a graph for an unfamiliar task. Validate the dependencies, allowed jobs and size before execution. A known digest gains little from rediscovering the same graph on every request.

## Revision

Use dependency edges for predictable work. Validate the graph, schedule ready nodes and publish their outputs only after successful execution.
