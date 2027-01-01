{"id": "lg-multi", "p": "ai", "g": "Agentic AI", "title": "Multi-agent workflows", "level": "Advanced", "tags": ["Coordinate specialists with an explicit supervisor graph", "LangGraph"], "prerequisites": "Conditional routing, role boundaries and validation", "related": ["lg-conditional", "lg-subgraph", "pattern-supervisor"], "sources": {"LangChain · Multi-agent systems": "https://docs.langchain.com/oss/python/langchain/multi-agent", "LangChain · Subagents": "https://docs.langchain.com/oss/python/langchain/multi-agent/subagents", "LangGraph · Workflows and agents": "https://docs.langchain.com/oss/python/langgraph/workflows-agents"}, "date": "2027-01-01", "module": "LangGraph"}

## Coordinate specialists with an explicit supervisor graph

A learner wants a lesson recommendation backed by a source and checked against a time allowance. A researcher can identify a relevant lesson. A planner can check whether it fits. A supervisor can send the task back for another candidate when the original choice is too long. This separation becomes useful when specialists have different tools or different access to information.

The graph should represent the work that remains. A supervisor reads the current evidence, chooses a role and verifies the returned proposal against the goal. Each specialist receives only the arguments required for its assignment. The control flow can be tested with deterministic specialists before binding any remote models.

## Keep the handoff small

The research worker receives a topic and previously rejected IDs. Its job is to propose one unseen candidate from a trusted catalog. The planning worker needs only the candidate duration and the available time. If the proposal is too long, record that fact and return control to the supervisor. Repeating exactly the same candidate after rejection would make no progress.

A finite candidate set gives this example a natural bound. If an actual researcher can discover infinitely many candidates, impose an independent delegation and time budget. Detect repeated IDs and refuse unsupported sources before sending results to another worker.

```dot
"Supervisor" -> "Research worker"
"Research worker" -> "Candidate record"
"Candidate record" -> "Planning worker"
"Planning worker" -> "Record rejection"
"Record rejection" -> "Supervisor"
"Planning worker" -> "Verified suggestion"
"Supervisor" -> "No candidates left"
```

## Worked example

A researcher first proposes an in-depth trees lecture and then a short exercise. The planner checks the duration of each. Express the handoff as a graph that cycles only when it has rejected an additional candidate. Compare a fifteen-minute break, a five-minute break and a topic with no catalog entry.

## Implementation

Install the required packages in a virtual environment with `python -m pip install langgraph==1.3.6`.

Save as `lg-multi.py` and run `python lg-multi.py` with Python 3.11 or newer.

```python
# dependency langgraph==1.3.6
from typing import TypedDict
from langgraph.graph import StateGraph, START, END

catalog = {"full": ("trees", 30), "quick": ("trees", 12)}

class Team(TypedDict, total=False):
    topic: str
    minutes: int
    rejected: list[str]
    candidate: str | None
    result: str

def search(topic, excluded):
    return next((k for k, (tag, _) in catalog.items()
                 if tag == topic and k not in excluded), None)

def supervisor(state):
    options = [k for k, (tag, _) in catalog.items() if tag == state["topic"]]
    if set(options) <= set(state["rejected"]):
        return {"result": "No fit"}
    return {"result": "search"}

def researcher(state):
    key = search(state["topic"], state["rejected"])
    if key not in catalog or key in state["rejected"] or catalog[key][0] != state["topic"]:
        raise ValueError("unsupported suggestion")
    return {"candidate": key}

def fits(duration, available):
    return 0 < duration <= available

def planner(state):
    key = state["candidate"]
    if fits(catalog[key][1], state["minutes"]):
        return {"result": "Study " + key}
    return {"rejected": state["rejected"] + [key], "result": "again"}

graph = StateGraph(Team)
for worker in [supervisor, researcher, planner]:
    graph.add_node(worker.__name__, worker)
graph.add_edge(START, "supervisor")
graph.add_conditional_edges("supervisor",
    lambda s: "researcher" if s["result"] == "search" else END, ["researcher", END])
graph.add_edge("researcher", "planner")
graph.add_conditional_edges("planner",
    lambda s: "supervisor" if s["result"] == "again" else END, ["supervisor", END])
app = graph.compile()

def run(topic, minutes):
    return app.invoke({"topic": topic, "minutes": minutes, "rejected": []},
                      config={"recursion_limit": 12})

for topic, minutes in [("trees", 15), ("trees", 5), ("graphs", 30)]:
    result = run(topic, minutes)
    print(result["result"], result["rejected"])
assert run("trees", 30)["rejected"] == []
```

```text
Study quick ['full']
No fit ['full', 'quick']
No fit []
```

## Reading the result

The first request rejects the thirty-minute lecture, then accepts the twelve-minute exercise. The second rejects both. The supervisor sees that the rejected set covers the topic's catalog and stops. The third request has no matching candidates and terminates before either specialist runs. A thirty-minute allowance accepts the first candidate immediately.

These are local role functions in a real LangGraph execution. The node wrappers see shared state and pass narrow arguments to the underlying selection rules. For a private service, enforce identity and access in the adapters. Distinct role names on their own create no security boundary.

## Decide whether a team is justified

For two records, filtering the catalog directly would be faster. The exercise isolates how feedback changes delegation. In a larger system compare completion quality, rejected candidate count, total model calls and time to first useful answer against a single-worker baseline. Repeated full scans can be replaced by a cursor or a filtered candidate index.

## Interview questions

### Why keep rejected IDs in state?

They make progress visible and allow the supervisor to rule out repeated work. They also explain why a later suggestion was selected.

### What if the planner returns an unsupported recommendation?

Validate the selected ID and duration against current catalog evidence. Reject an invented or outdated candidate before showing it to the learner.

### When should the workflow ask for help?

If no eligible option fits, ask whether the learner can change the time or topic. A budget stop should be reported separately from an exhaustive no-match result.

## Revision

Represent delegation and return paths explicitly. Require useful evidence at each transition, keep track of rejected work and bound both the graph and the underlying calls.
