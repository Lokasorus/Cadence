{"id": "lg-cycles", "p": "ai", "g": "Agentic AI", "title": "Cycles", "level": "Intermediate", "tags": ["Give a graph cycle a measurable way to end", "LangGraph"], "prerequisites": "Conditional edges, counters and termination", "related": ["lg-conditional", "agent-loop", "pattern-correction"], "sources": {"LangGraph · Graph recursion limits": "https://docs.langchain.com/oss/python/langgraph/errors/GRAPH_RECURSION_LIMIT", "LangGraph · Graph API": "https://docs.langchain.com/oss/python/langgraph/graph-api", "LangGraph · Build checklist for the Graph API": "https://docs.langchain.com/oss/python/langgraph/use-graph-api"}, "date": "2027-01-01", "module": "LangGraph"}

## Give a graph cycle a measurable way to end

A tutor must shorten an answer until it fits a revision card. A single rewrite might be sufficient, but another attempt may be needed. A cycle allows the graph to route from the size check back to the shortening node. Without a progress rule the same oversized answer could be sent through the graph again and again.

A cycle is useful when the need for another iteration depends on the latest result. Identify a measurable objective, such as the excess word count, and distinguish success from a stalled revision. Keep a hard attempt budget even when the objective normally improves. A model could alternate among many different answers of the same length.

## Use two layers of stopping

The application can stop when the text fits, the last attempt made no progress or the revision allowance is spent. Return a distinct status for each condition so the caller knows whether the result is ready. A separate graph recursion limit protects against an incorrect path or an unexpected loop elsewhere in the program.

The recursion setting counts graph execution steps. It is not the number of business revisions. One revise-and-check cycle may consume multiple steps. Size the graph limit with room for the final check and exit. If the runtime limit is reached, diagnose the graph and the state that failed to progress.

```dot
"Check length" -> "Ready"
"Check length" -> "Stop for review"
"Check length" -> "Shorten draft"
"Shorten draft" -> "Record progress"
"Record progress" -> "Check length"
```

## Worked example

Use a word-count limit of four. A local shortening function removes the last word on each pass, while another returns the input unchanged. The first graph should finish after two revisions, the second should stop on the first stalled pass. A third run has only one revision available.

## Implementation

Install the required packages in a virtual environment with `python -m pip install langgraph==1.3.6`.

Save as `lg-cycles.py` and run `python lg-cycles.py` with Python 3.11 or newer.

```python
# dependency langgraph==1.3.6
from typing import TypedDict
from langgraph.graph import StateGraph, START, END

class Draft(TypedDict, total=False):
    text: str
    limit: int
    attempts: int
    budget: int
    stalled: bool
    status: str

def check(state):
    if len(state["text"].split()) <= state["limit"]:
        return {"status": "ready"}
    if state.get("stalled"):
        return {"status": "stalled"}
    if state["attempts"] >= state["budget"]:
        return {"status": "limit"}
    return {"status": "revise"}

def build(transform):
    def shorten(state):
        old = state["text"].split()
        new = transform(old.copy())
        return {"text": " ".join(new), "attempts": state["attempts"]+1,
                "stalled": len(new) >= len(old)}

    graph = StateGraph(Draft)
    graph.add_node("check", check)
    graph.add_node("shorten", shorten)
    graph.add_edge(START, "check")
    graph.add_conditional_edges("check", lambda s: s["status"],
        {"ready": END, "stalled": END, "limit": END, "revise": "shorten"})
    graph.add_edge("shorten", "check")
    return graph.compile()

normal = build(lambda words: words[:-1])
unchanged = build(lambda words: words)
request = {"text": "Queue order follows arrival time exactly",
           "limit": 4, "budget": 3, "attempts": 0}
for graph, budget in [(normal, 3), (unchanged, 3), (normal, 1)]:
    row = graph.invoke({**request, "budget": budget}, config={"recursion_limit": 16})
    print(row["status"], row["attempts"], len(row["text"].split()))
assert normal.invoke({**request, "limit": 6})["attempts"] == 0
```

```text
ready 2 4
stalled 1 6
limit 1 5
```

## Reading the result

The initial six-word draft exceeds the limit. Removing one word twice reaches four, and the next check reports ready. The identity transformation triggers stalled after one attempt. The limited graph improves the text but still has five words when its allowance ends. A six-word allowance reaches success without calling the revision node.

The word remover deliberately isolates the loop mechanism. Cutting a sentence can remove a crucial qualification. A genuine card editor must also verify meaning and evidence before publishing. If the objective permits a temporary increase in length, a strict per-step decrease rule may be too restrictive. A finite patience counter or a best-seen score can be more appropriate.

## Estimate total work

This graph performs one initial check and two node executions per revision. Splitting and joining text costs work proportional to its current length. Repeatedly dropping one word can lead to quadratic total text processing. Direct truncation is cheaper for a mechanical limit, while an iterative workflow is useful for transformations with unpredictable outcomes.

## Interview questions

### Why check success before testing the attempt budget?

The final permitted attempt may have met the goal. Testing the budget first could incorrectly classify a successful result as a failure.

### Does raising the recursion limit fix a stuck graph?

It allows more steps. A loop whose state never changes still needs a progress condition or a corrected routing rule.

### How would you test a cycle involving a model?

Supply recorded responses that improve, repeat and alternate. Verify the selected exit reason, cost and number of actual calls for each sequence.

## Revision

State a success condition and a progress measure. Bound revisions separately from graph execution steps and test every exit path.
