{"id": "agent-architecture", "p": "ai", "g": "Agentic AI", "title": "Architecture", "level": "Intermediate", "tags": ["Trace a request through an agent runtime", "Foundations"], "prerequisites": "Interfaces, data classes and basic application design", "related": ["agent-autonomy", "agent-vs-llm", "ai-observability"], "sources": {"LangChain · Agents": "https://docs.langchain.com/oss/python/langchain/agents", "LangGraph · Graph API": "https://docs.langchain.com/oss/python/langgraph/graph-api", "Wang et al. · Survey on LLM-based autonomous agents": "https://arxiv.org/abs/2308.11432"}, "date": "2027-01-01", "module": "Foundations"}

## Trace a request through an agent runtime

Consider a revision assistant that selects a topic, looks up its prerequisites and explains what to study first. If the assistant recommends an unavailable lesson, several components could be responsible. The planner may have chosen the wrong topic, a lookup may have returned old data or the renderer may have reversed the order. A single large function makes these failures hard to isolate.

An agent architecture defines responsibilities and the data exchanged across them. A host accepts a goal and supplies the session context. A decision component proposes the next operation from a compact state. A controller checks the proposal and enforces limits. Tool adapters communicate with services. A state update incorporates results, and a renderer turns a confirmed outcome into something the learner can use.

## Choose two representations of state

The working view should contain the facts needed for the next decision. A trace records how the system got there. Putting the entire trace into every model call increases cost and may expose data unrelated to the current decision. Keeping only the final answer makes diagnosis difficult. Give each component the smallest view that supports its job.

Interfaces also let an application substitute a local dictionary for a network catalog during tests. Failures can then be reproduced without asking a model to emit the same decision twice. Keep the input and output contracts stable and change one component at a time.

```dot
"Host goal" -> "Controller"
"Controller" -> "Planner"
"Planner" -> "Checked proposal"
"Checked proposal" -> "Catalog adapter"
"Catalog adapter" -> "State update"
"State update" -> "Controller"
"Controller" -> "Result and trace"
```

## Worked example

Build a read-only assistant that follows a chain of prerequisites until it reaches a lesson with no earlier requirement. The catalog stores at most one prerequisite per topic. A missing topic and an explicitly empty prerequisite have different meanings. Inject a second catalog with a cycle to test the controller independently.

## Implementation

Save as `agent-architecture.py` and run `python agent-architecture.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class State:
    topic: str
    path: tuple = ()

def plan(view):
    return "lookup", view.topic

def incorporate(state, previous):
    return State(previous, state.path + (state.topic,))

def run(goal, decide, lookup, limit=6):
    state = State(goal)
    trace = []
    for _ in range(limit):
        operation, topic = decide(state)
        if operation != "lookup" or topic != state.topic:
            return "invalid proposal", trace
        if topic in state.path:
            return "cycle", trace
        try:
            parent = lookup(topic)
        except KeyError:
            return "missing topic", trace
        trace.append((operation, topic, parent))
        if parent is None:
            return " -> ".join(reversed(state.path + (topic,))), trace
        state = incorporate(state, parent)
    return "limit", trace

catalog = {"trees": "recursion", "recursion": "functions", "functions": None}
path, log = run("trees", plan, catalog.__getitem__)
print(path)
print(log)
assert path == "functions -> recursion -> trees"
broken = {"trees": "graphs", "graphs": "trees"}
print(run("trees", plan, broken.__getitem__)[0])
assert run("queues", plan, catalog.__getitem__)[0] == "missing topic"
assert run("trees", plan, catalog.__getitem__, 1)[0] == "limit"
assert run("trees", lambda _: ("edit", "trees"), catalog.__getitem__)[1] == []
```

```text
functions -> recursion -> trees
[('lookup', 'trees', 'recursion'), ('lookup', 'recursion', 'functions'), ('lookup', 'functions', None)]
cycle
```

## Reading the result

The controller accepts a lookup of trees. The adapter returns recursion, so the next view contains recursion and a path holding trees. The third lookup returns an explicit empty prerequisite. The renderer reverses the visited sequence to put the foundational lesson first. In the cyclic catalog the repeated topic is detected before the third service call.

The planner here always asks for the current topic. Replacing it with a model makes sense only if there are genuinely different choices to make. A complete prerequisite graph may have many parents. A visited set and a topological ordering can then replace this linear traversal. Repeated tuple copying and membership checks in this small example take quadratic work in the path length.

## Operate the components separately

Record a run ID, bounded event summaries, operation durations and controlled error categories. Store sensitive details only where needed. A mismatch between proposed and executed operations is a controller issue. A valid operation returning obsolete facts points toward the adapter or its data source. This distinction guides the next test.

## Interview questions

### Why make state immutable here?

Each update creates a new value. A later change cannot silently rewrite an earlier view, making replay and debugging easier.

### Where should a step limit live?

The controller owns the loop and can enforce a limit independently of model output. Tool-specific quotas can also be applied inside adapters.

### How do you replace the local catalog with a real one?

Preserve the distinction between a known terminal lesson, an unknown identifier and a temporary failure. Add timeouts and typed errors at the adapter boundary, then rerun the same controller tests.

## Revision

Give the decision component, controller, tools, state and renderer explicit contracts. Test the path from a proposal to an observation and from that observation to the final answer.
