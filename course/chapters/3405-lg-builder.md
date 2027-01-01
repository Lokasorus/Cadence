{"id": "lg-builder", "p": "ai", "g": "Agentic AI", "title": "StateGraph", "level": "Intermediate", "tags": ["Build and compile two policies from the same StateGraph components", "LangGraph"], "prerequisites": "Graph nodes, edges and conditional routing", "related": ["lg-conditional", "lg-state", "fw-langgraph"], "sources": {"LangGraph · Graph API": "https://docs.langchain.com/oss/python/langgraph/graph-api", "LangGraph · Build checklist for the Graph API": "https://docs.langchain.com/oss/python/langgraph/use-graph-api", "LangGraph · Testing": "https://docs.langchain.com/oss/python/langgraph/test"}, "date": "2027-01-01", "module": "LangGraph"}

## Build and compile two policies from the same StateGraph components

A tutoring team wants two versions of a study-card pipeline. The ordinary version checks that an answer exists. A second version checks the answer and requires a source reference before displaying it. The two versions should use the same normalization and rendering logic. A graph factory can assemble the required steps once for each policy.

StateGraph is a builder. It associates a state schema with named operations and transitions. The builder records the structure. Compilation returns a runnable graph that can accept independent inputs. The distinction matters when deciding whether a choice belongs to construction time or execution time.

## Separate configuration from request data

A service may choose a review policy at deployment or for a trusted course configuration. Build a graph with the corresponding verification steps. A learner's request supplies the card data, while the host selects the compiled graph. Exposing a flag that lets an ordinary request remove a required check would undermine the policy.

A separate graph per configuration can simplify inspection when there are only a few variants. When many combinations exist, share one graph and represent permitted decisions through checked state and conditional edges. Register stable node names in either design so traces and saved execution state remain understandable.

```dot
"StateGraph builder" -> "Shared normalization"
"Shared normalization" -> "Check answer"
"Check answer" -> "Render basic"
"Check answer" -> "Check source"
"Check source" -> "Render reviewed"
"Render basic" -> "Compiled policy A"
"Render reviewed" -> "Compiled policy B"
```

## Worked example

Create a builder factory that inserts an extra gate only for the reviewed policy. Compile both versions. Run the same uncited card through both and inspect the registered graph nodes. A cited card should pass through the reviewed version. A blank answer should fail both.

## Implementation

Install the required packages in a virtual environment with `python -m pip install langgraph==1.3.6`.

Save as `lg-builder.py` and run `python lg-builder.py` with Python 3.11 or newer.

```python
# dependency langgraph==1.3.6
from typing import TypedDict
from langgraph.graph import START, END, StateGraph

class Card(TypedDict, total=False):
    text: str
    source: str
    valid: bool
    display: str

def normalize(card):
    return {"text": card["text"].strip(), "source": card.get("source", "").strip()}

def check_answer(card):
    return {"valid": bool(card["text"])}

def check_source(card):
    return {"valid": card["valid"] and card["source"] in {"guide-1", "guide-2"}}

def render(card):
    return {"display": card["text"] if card["valid"] else "Needs review"}

def build(reviewed):
    graph = StateGraph(Card)
    steps = [normalize, check_answer]
    if reviewed:
        steps.append(check_source)
    steps.append(render)
    previous = START
    for fn in steps:
        graph.add_node(fn.__name__, fn)
        graph.add_edge(previous, fn.__name__)
        previous = fn.__name__
    graph.add_edge(previous, END)
    return graph.compile()

basic, strict = build(False), build(True)
draft = {"text": "  A stack uses LIFO. "}
for app in [basic, strict]:
    print("check_source" in app.get_graph().nodes, app.invoke(draft)["display"])
    assert app.invoke({"text": "  ", "source": "guide-1"})["display"] == "Needs review"
verified = strict.invoke({**draft, "source": "guide-1"})
print(verified["display"])
assert verified["valid"]
```

```text
False A stack uses LIFO.
True Needs review
A stack uses LIFO.
```

## Reading the result

The basic graph has no check_source node. It trims and displays the answer. The reviewed graph contains the additional check and refuses the uncited draft. The check preserves a previous false result, so a valid source cannot turn an empty answer into an accepted one. Passing a recognized source ID makes the final example displayable.

The source check establishes membership in a small registry. It cannot verify whether the identified guide supports the sentence. Add a passage-level support check when factual grounding is required. The two diagrams implied by the factory are different compiled topologies. The current diagram shows the construction choices, and each invocation follows only the selected variant.

## Test structure and behavior separately

Inspect the compiled graph to catch an omitted required step. Invoke it with inputs that distinguish the policies to catch a present but ineffective gate. Keep the graph instances outside a hot request loop when their configuration is fixed. Compilation and setup overhead can otherwise exceed the cost of small nodes.

## Interview questions

### Why use a factory instead of editing a compiled graph?

A factory constructs a complete, independently testable topology from known configuration. Rebuilding deliberately also makes it clear which version handles each request.

### Does successful compilation prove that validation is correct?

Compilation catches structural issues. A node can still return an incorrect decision or overwrite a prior failure, so policy-specific cases are essential.

### What happens if a node name changes during deployment?

Existing traces and durable runs may still refer to the old name. Check compatibility and migrate or finish in-flight executions before removing a referenced node.

## Revision

Choose stable construction-time policies, compile deliberately and test both the graph structure and the outputs that distinguish each policy.
