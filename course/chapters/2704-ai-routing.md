{"id": "ai-routing", "p": "ai", "g": "Generative AI", "title": "Routing", "level": "Intermediate", "tags": ["Select an eligible model using estimated task value", "Production"], "prerequisites": "Model evaluation, expected cost and task classification", "related": ["llm-evaluation", "prompt-eval", "llm-window"], "sources": {"Ong et al. · RouteLLM": "https://arxiv.org/abs/2406.18665", "Liang et al. · Holistic evaluation of language models": "https://arxiv.org/abs/2211.09110", "OpenAI API · Cost optimization": "https://platform.openai.com/docs/guides/cost-optimization"}, "date": "2027-01-01", "module": "Production"}

## Select an eligible model using estimated task value

A short grammar correction may run well on a compact model. A comparison of conflicting course rules may benefit from a stronger one. Always choosing the cheapest model can increase failures and retries. Always choosing the most capable model can waste budget on simple requests. A router selects a model before generation using the request and measured behavior on similar tasks.

## Apply constraints before optimization

Check the required modalities, input and output token limits, data handling policy and available endpoints. Exclude candidates that cannot meet hard requirements. A model with high expected quality outside the permitted data boundary is ineligible. If nothing qualifies, return a clear no-route result instead of silently weakening a requirement.

For each eligible model m, estimate the probability of task failure on comparable examples. Convert failures and invocation costs to common units. The expected burden is the direct price plus the estimated failure probability times the cost of failure. A richer model can incorporate retry costs and latency. The estimates are only useful if they reflect the current workload.

```math
m^*(x)=\arg\min_{m\in E(x)}\left[c_m(x)+(1-\widehat{p}_m(x))F(x)\right]
```

Here E is the eligible set, p estimates success and F is the cost assigned to failing the task. A learned router might estimate relative model preference rather than absolute correctness. Do not treat those signals as interchangeable without calibration.

```dot
"Request features" -> "Policy and context gates"
"Policy and context gates" -> "Eligible small model"
"Policy and context gates" -> "Eligible large model"
"Eligible small model" -> "Expected cost"
"Eligible large model" -> "Expected cost"
"Expected cost" -> "Lowest eligible total"
```

## Worked example

Use synthetic costs in points. The small model costs one and the large model costs four. For a simple task their success estimates are 0.95 and 0.98. For a complex task they are 0.60 and 0.90. A failure costs twenty. Only the small model is approved for restricted text. Compare the routes for several sizes and scopes.

## Implementation

Save as `ai-routing.py` and run `python ai-routing.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Model:
    name: str
    window: int
    local: bool
    price: int
    success: dict

models = [
    Model("small", 1024, True, 1, {"simple": .95, "complex": .60}),
    Model("large", 4096, False, 4, {"simple": .98, "complex": .90})]

def choose(task, required, restricted, penalty=20):
    if required <= 0 or penalty < 0:
        raise ValueError("invalid budget")
    options = []
    for m in models:
        if required > m.window or (restricted and not m.local):
            continue
        if task not in m.success:
            continue
        loss = m.price + (1 - m.success[task])*penalty
        options.append((loss, m.name))
    if not options:
        return None
    loss, name = min(options)
    return name, round(loss, 2)

for args in [("simple", 200, False), ("complex", 900, False),
             ("complex", 900, True), ("complex", 1200, True)]:
    print(choose(*args))
assert choose("complex", 900, False, penalty=5)[0] == "small"
assert choose("simple", 1025, False)[0] == "large"
assert choose("unknown", 100, False) is None
```

```text
('small', 2.0)
('large', 6.0)
('small', 9.0)
None
```

## Reading the result

For a simple request the small model scores two cost units against 4.4 for the large model. For complex work the comparison changes to nine versus six. The restricted 900-token request uses the small model because the large one is excluded. At 1,200 tokens neither model is eligible. Required tokens include reserved generation capacity.

These constants illustrate a decision rule. They are not measured model prices or accuracies. Real routing needs a labeled development set and monitoring of drift. Score model choices on matched examples and account for the cost of the router itself. A costly classifier can consume the savings it is supposed to create.

## Watch for selective feedback

After routing, outcomes for unchosen models are usually unavailable. Evaluating only chosen completions can hide regressions in the router. Run a controlled offline comparison on representative, permitted examples and compare it with simple fixed-model baselines. Report performance by task family and scope.

## Interview questions

### Where is the break-even point for complex tasks?

The large model costs three more and reduces failure probability by 0.30. It becomes preferable when the failure cost exceeds ten units under these estimates.

### Why keep data policy separate from cost?

A hard restriction defines which models may see a request. A weighted penalty could be outweighed by apparent savings and allow an impermissible route.

### What if the task classifier is uncertain?

Use a validated conservative route, ask for clarification or record a no-route decision. Include uncertain cases in evaluation because the router's own errors affect total success.

## Revision

Filter candidates by hard requirements, compare expected cost on measured task slices and retain an explicit no-route outcome.
