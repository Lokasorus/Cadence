{"id": "multi-team-eval", "p": "ai", "g": "Agentic AI", "title": "Evaluation across agents", "level": "Advanced", "tags": ["Measure the contribution of the whole team", "Multi-agent"], "prerequisites": "Paired comparisons and team workflows", "related": ["multi-evaluation", "multi-research", "ai-cost"], "sources": {"Anthropic · Demystifying evals for AI agents": "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents", "Cemri et al. · Why do multi-agent LLM systems fail?": "https://arxiv.org/abs/2503.13657", "LangSmith · Trajectory evaluations": "https://docs.langchain.com/langsmith/trajectory-evals"}, "date": "2027-01-01", "module": "Multi-agent"}

## Measure the contribution of the whole team

Each specialist can score well on isolated tasks while the combined system fails. A retriever may find the correct evidence and a writer may express it clearly, yet the coordinator can attach the evidence to the wrong claim. Team evaluation needs cases that cross boundaries and a grader that inspects the final outcome.

Run a baseline and a candidate on the same problems. Hold the corpus, tool permissions, evaluator and budget policy fixed. Record outcomes by case ID so an improvement on one task cannot hide a regression on a different task. For stochastic policies repeat runs across comparable conditions and keep the individual observations.

## Localize a regression

A trajectory is the ordered record of decisions and observations. Use it to locate missing handoffs, invalid assignments and ignored evidence. Several trajectories may be valid. Grade necessary constraints and final correctness before requiring an exact reference sequence.

An ablation removes one participant or capability while keeping the rest of the system as similar as possible. A change in performance provides evidence about its contribution under those conditions. Shared infrastructure and changes in total context can confound the comparison.

```dot
"same case IDs" -> "single agent"
"same case IDs" -> "team"
"single agent" -> "paired outcomes"
"team" -> "paired outcomes"
"paired outcomes" -> "wins, losses and cost"
"paired outcomes" -> "diagnose handoffs"
```

## Worked example

A baseline and a two-stage team answer four questions from a miniature corpus. The team supplies evidence for two formerly missed cases but drops a required reference on another. A simple grader requires the answer and matching evidence. Total cost includes calls spent on unsuccessful cases.

## Implementation

Save as `multi-team-eval.py` and run `python multi-team-eval.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Outcome:
    answer: str
    source: str
    cost: int

gold = {"a":("red","D1"), "b":("blue","D2"),
        "c":("east","D3"), "d":("west","D4")}
solo = {"a":Outcome("red","D1",2), "b":Outcome("blue","D2",2),
        "c":Outcome("east","",2), "d":Outcome("unknown","",2)}
team = {"a":Outcome("red","",3), "b":Outcome("blue","D2",3),
        "c":Outcome("east","D3",4), "d":Outcome("west","D4",5)}

def grade(runs):
    if runs.keys() != gold.keys():
        raise ValueError("unpaired data")
    passed = {k for k,r in runs.items() if (r.answer,r.source) == gold[k]}
    total = sum(r.cost for r in runs.values())
    return passed, total / len(passed) if passed else None

base, before = grade(solo)
candidate, after = grade(team)
wins, losses = candidate-base, base-candidate
assert wins == {"c","d"} and losses == {"a"}
assert before == 4 and after == 5
print("wins", sorted(wins), "losses", sorted(losses))
print("cost per success", before, after)
for key in sorted(losses):
    print(key, "missing citation" if not team[key].source else "inspect")
```

```text
wins ['c', 'd'] losses ['a']
cost per success 4.0 5.0
a missing citation
```

## Reading the result

The team increases completed cases from two to three but costs fifteen units instead of eight. Dividing by accepted outcomes gives five units per success against four. The dropped citation identifies a boundary worth inspecting. It does not reveal whether retrieval failed or the writer discarded a valid reference. Compare the corresponding traces to distinguish them.

This fixture tests the evaluator, without claiming that one architecture wins generally. On a realistic suite analyze by difficulty, task family and consequence. Keep timeout records with their spent cost and compare tail latency alongside quality. Set hard safety conditions separately so an average gain cannot erase a prohibited action.

## Interview questions

### Why insist on matching case IDs?

A candidate that silently drops difficult cases can inflate its apparent accuracy. Record explicit failures for missing runs before comparing.

### How can both systems have the same accuracy and different behavior?

They may succeed on different cases. A paired table shows new failures and recoveries even when their counts cancel.

### When is an expensive team justified?

When the additional accepted outcomes justify the incremental cost and latency for the intended workload, with all required controls satisfied.

## Revision

Evaluate end-to-end outcomes on matched problems, inspect regressions at handoffs and include failed attempts in the cost denominator analysis.
