{"id": "lg-state", "p": "ai", "g": "Agentic AI", "title": "State", "level": "Intermediate", "tags": ["Define the information that crosses graph boundaries", "LangGraph"], "prerequisites": "Typed dictionaries, fields and partial updates", "related": ["fw-langgraph", "mem-state", "agent-architecture"], "sources": {"LangGraph · Graph API": "https://docs.langchain.com/oss/python/langgraph/graph-api", "LangGraph · Build checklist for the Graph API": "https://docs.langchain.com/oss/python/langgraph/use-graph-api", "LangGraph · Overview": "https://docs.langchain.com/oss/python/langgraph/overview"}, "date": "2027-01-01", "module": "LangGraph"}

## Define the information that crosses graph boundaries

A tutoring graph receives a topic and returns a recommendation. In between, several steps compute a difficulty band and look up a lesson ID. The caller should see the recommendation without depending on the names of all those intermediate fields. LangGraph can describe separate input, internal and output schemas for this purpose.

State is the collection of values available to graph nodes. A key names a channel of information. A node can return a partial update containing just the keys it changes. The runtime combines updates according to each key's configured rule. A simple sequential key with no special reducer receives the latest assigned value. Concurrent updates to the same key require more care.

## Distinguish a schema from an access policy

The input schema describes the data accepted at graph entry. The output schema selects the visible result at the graph boundary. Internal fields may still appear in traces or checkpoints. Keeping a value out of the return dictionary is useful for interface stability, but does not establish confidentiality. Avoid storing unrelated private data in the first place.

A TypedDict documents the expected Python shapes. It does not automatically enforce value ranges at runtime. Validate untrusted input at the application boundary and check required intermediate fields before using them. A missing key and an explicit null can have different meanings, particularly when the next node decides whether a lookup has occurred.

```dot
"Input schema" -> "Topic and experience"
"Topic and experience" -> "Internal difficulty"
"Internal difficulty" -> "Select lesson"
"Select lesson" -> "Output schema"
"Output schema" -> "Recommendation only"
```

## Worked example

The caller supplies a topic and the number of completed exercises. Derive a difficulty band, then choose a lesson. Use separate internal and output fields. Confirm that the returned object contains just the recommendation and that the initial request is unchanged.

## Implementation

Install the required packages in a virtual environment with `python -m pip install langgraph==1.3.6`.

Save as `lg-state.py` and run `python lg-state.py` with Python 3.11 or newer.

```python
# dependency langgraph==1.3.6
from typing import TypedDict
from langgraph.graph import START, END, StateGraph

class Request(TypedDict):
    topic: str
    completed: int

class Response(TypedDict):
    recommendation: str

class State(Request, Response, total=False):
    band: str
    lesson_id: str

def assess(state: Request):
    n = state["completed"]
    if type(n) is not int or n < 0:
        raise ValueError("invalid count")
    return {"band": "intro" if n < 3 else "practice"}

def select(state: State):
    code = {"intro": "01", "practice": "02"}[state["band"]]
    return {"lesson_id": state["topic"] + "-" + code}

def present(state: State):
    return {"recommendation": "Open " + state["lesson_id"]}

builder = StateGraph(State, input_schema=Request, output_schema=Response)
builder.add_node("assess", assess)
builder.add_node("select", select)
builder.add_node("present", present)
builder.add_edge(START, "assess")
builder.add_edge("assess", "select")
builder.add_edge("select", "present")
builder.add_edge("present", END)
graph = builder.compile()

request = {"topic": "queues", "completed": 2}
result = graph.invoke(request)
print(result)
print(graph.invoke({"topic": "queues", "completed": 3}))
assert result == {"recommendation": "Open queues-01"}
assert set(request) == {"topic", "completed"}
```

```text
{'recommendation': 'Open queues-01'}
{'recommendation': 'Open queues-02'}
```

## Reading the result

The first node returns only a band. The original topic remains available to the selector, which creates an internal lesson ID. The final node produces the recommendation, and the output schema filters the public result. Moving the exercise count from two to three changes the chosen identifier at the exact boundary.

The internal TypedDict inherits the published interfaces. Runtime state is populated in stages even though some fields are needed only later. For strict static analysis, use separate node input types or mark intermediate keys as optional and check availability. The small graph assumes that the topic has already been selected from a valid catalog.

## Keep state small and meaningful

Large passages copied into every checkpoint can dominate storage. Prefer stable references and source revisions when a later node can retrieve the same data safely. Avoid redundant fields whose values can disagree unless retaining both is necessary for audit. Test the public output contract when refactoring internal state.

## Interview questions

### Why have separate input and output schemas?

They keep callers independent of private intermediate fields and show which values enter or leave the graph. Internal processing can evolve without exposing every detail.

### What happens to a field omitted from a node update?

In this sequential graph the previous value remains available. To remove or reset a value deliberately, use a representation and update rule that explicitly support that change.

### Does an output filter protect a value in saved checkpoints?

No. Checkpoints and tracing have separate storage and access policies. Review what is stored and who can read it.

## Revision

Declare the public boundaries and the intermediate data the graph actually needs. Validate values explicitly and check that partial updates preserve useful state.
