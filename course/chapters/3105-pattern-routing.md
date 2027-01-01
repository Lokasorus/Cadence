{"id": "pattern-routing", "p": "ai", "g": "Agentic AI", "title": "Routing", "level": "Intermediate", "tags": ["Route a request to a complete workflow", "Patterns"], "prerequisites": "Classification, expected cost and evaluation", "related": ["tool-selection", "agent-decisions", "ai-routing"], "sources": {"LangGraph · Workflows and agents": "https://docs.langchain.com/oss/python/langgraph/workflows-agents", "Ong et al. · RouteLLM": "https://arxiv.org/abs/2406.18665", "Anthropic · Building effective agents": "https://www.anthropic.com/engineering/building-effective-agents"}, "date": "2027-01-01", "module": "Patterns"}

## Route a request to a complete workflow

A study assistant receives a definition request, a question about a private notebook and a request to compare two research articles. One prompt containing every instruction could handle some requests, but it also gives the model unnecessary context and forces unrelated tasks into the same evaluation. Routing selects a specialized path before most of the work begins.

A route can represent an entire workflow with its own evidence requirements, model choice and validation policy. A definition can use a local glossary. A notebook question requires scoped retrieval. A comparison needs two source records and supporting quotations. This decision takes place at a different level from selecting a single tool inside a workflow.

## Handle uncertainty before dispatch

A classifier can return a score for each route. The highest score tells you which candidate leads. The gap between the two highest scores indicates how close the decision is under that scoring rule. A low winning score and a narrow margin can both justify clarification. Neither quantity automatically represents a calibrated probability.

Test a threshold on labeled requests that were held out from classifier development. Distinguish a wrong route from a clarification. Costly or sensitive routes can require additional checks after selection. An unavailable notebook should stay unavailable even if the routing score is high.

```dot
"Request" -> "Candidate scores"
"Candidate scores" -> "Clarify weak lead"
"Candidate scores" -> "Check route access"
"Check route access" -> "Glossary"
"Check route access" -> "Personal retrieval"
"Check route access" -> "Paper comparison"
```

## Worked example

A fixture supplies three normalized integer scores out of one hundred for each request. Require a leading score of at least sixty and a margin of at least twenty. A valid comparison also requires exactly two paper references. Count the estimated workflow cost only for requests that actually enter a route.

## Implementation

Save as `pattern-routing.py` and run `python pattern-routing.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Request:
    label: str
    scores: tuple
    papers: tuple = ()
    notebook: bool = False

paths = ("glossary", "notebook", "compare")
units = {"glossary": 1, "notebook": 3, "compare": 8}

def choose(request):
    scores = request.scores
    if len(scores) != len(paths) or sum(scores) != 100 or min(scores) < 0:
        raise ValueError("invalid scores")
    ranking = sorted(zip(scores, paths), reverse=True)
    (best, route), (next_score, _) = ranking[:2]
    if best < 60 or best - next_score < 20:
        return "clarify"
    if route == "notebook" and not request.notebook:
        return "unavailable"
    if route == "compare" and (len(request.papers) != 2 or len(set(request.papers)) != 2):
        return "choose two papers"
    return route

requests = [
    Request("queue meaning", (86, 10, 4)),
    Request("my queue note", (8, 90, 2), notebook=True),
    Request("compare results", (4, 6, 90), ("P1", "P2")),
    Request("look up queues", (50, 46, 4)),
    Request("my notes", (10, 85, 5)),
    Request("compare papers", (10, 5, 85), ("P1",))
]
decisions = [choose(item) for item in requests]
print(decisions)
print("workflow units", sum(units.get(x, 0) for x in decisions))
assert decisions[:3] == list(paths)
assert choose(Request("boundary", (60, 40, 0))) == "glossary"
```

```text
['glossary', 'notebook', 'compare', 'clarify', 'unavailable', 'choose two papers']
workflow units 12
```

## Reading the result

The first three requests enter different workflows for a total of twelve illustrative units. The fourth needs clarification. The fifth lacks notebook access. The last needs another paper. These are distinct outcomes. A general fallback that invents a notebook answer would violate the evidence requirement even if the fallback model is very capable.

The example isolates the routing policy by supplying scores. A learned classifier or a language model could provide those scores in a deployed system, with held-out calibration and drift monitoring. The controller still checks paper references and current access. The estimate omits classification, clarification and verification costs, which should be included in a full comparison.

## Measure the effect downstream

Inspect per-route precision and recall, clarification frequency and end-to-end task success. A highly accurate classifier can still make the most expensive mistakes on rare requests. Compare a routed system with a common baseline using the same request mix, permission checks and quality rubric.

## Interview questions

### Why is a high winning score sometimes insufficient?

A well-classified request can still lack required evidence or permission. Selection determines the appropriate path, while its preconditions decide whether it can run.

### How do you route a request that needs two workflows?

Represent both subgoals explicitly, check each route's scope and combine only the verified results. A single-label classifier loses information about mixed requests.

### What happens when a new route is added?

Existing score distributions and boundaries can change. Retest old routes, new routes and ambiguous cases before relying on previous thresholds.

## Revision

Pick a workflow using measured evidence, give ambiguous requests a clarification path and validate workflow prerequisites before paying for execution.
