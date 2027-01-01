{"id": "prompt-eval", "p": "ai", "g": "Generative AI", "title": "Evaluation", "level": "Intermediate", "tags": ["Choose an evaluation that exposes prompt regressions", "Prompting"], "prerequisites": "Classification, evaluation splits and prompt contracts", "related": ["prompt-zero", "llm-evaluation", "prompt-structured"], "sources": {"OpenAI API · Evaluation best practices": "https://platform.openai.com/docs/guides/evaluation-best-practices", "Scikit-learn · Metrics and scoring": "https://scikit-learn.org/stable/modules/model_evaluation.html", "Zheng et al. · Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena": "https://arxiv.org/abs/2306.05685"}, "date": "2027-01-01", "module": "Prompting"}

## Choose an evaluation that exposes prompt regressions

A new routing prompt raises overall accuracy from 75 to 87.5 percent. On closer inspection it sends a question about moving a study session directly to the planner even when the user only asked what would happen. The headline rate treats a costly false positive and a harmless extra clarification equally. A useful evaluation starts with the decision that the output controls.

## Define cases, labels and costs

Build a reviewed case set containing clear requests, negations, indirect questions, mixed intents and missing details. Keep closely related examples in the same split. Use development cases while editing the prompt and freeze a separate acceptance set. Store the expected label, reason and slice for every case. A disputed label should trigger a review of the policy.

For a positive label PLAN, a true positive is a correct plan route. A false positive sends another category to planning. A false negative misses a genuine plan request. Precision measures how often a proposed route is correct. Recall measures how many real requests are found. Their harmonic mean balances the two, but explicit error costs can encode a different priority.

```math
P=\frac{TP}{TP+FP},\qquad R=\frac{TP}{TP+FN},\qquad
F_1=\frac{2TP}{2TP+FP+FN}
```

Report a missing denominator deliberately. A model that never emits PLAN has no measurable positive precision in that sample. Counting invalid strings as an ordinary negative can also hide interface failures. Track invalid responses independently.

```dot
"Frozen cases" -> "Prompt A"
"Frozen cases" -> "Prompt B"
"Prompt A" -> "Matched predictions"
"Prompt B" -> "Matched predictions"
"Matched predictions" -> "Error costs"
"Matched predictions" -> "Slice review"
```

## Worked example

Take eight labeled requests. The first three should route to planning. A conservative prompt misses two planning requests. A broader prompt catches both but also sends one unrelated message to planning. Assume a false positive costs five units and a missed positive costs one. Keep both raw accuracy and the cost calculation visible.

## Implementation

Save as `prompt-eval.py` and run `python prompt-eval.py` with Python 3.11 or newer.

```python
gold = ["PLAN"] * 3 + ["OTHER"] * 5
runs = {
    "A": ["PLAN"] + ["OTHER"] * 7,
    "B": ["PLAN"] * 4 + ["OTHER"] * 4}

def report(truth, predicted):
    if not truth or len(truth) != len(predicted):
        raise ValueError("unpaired or empty")
    tp = fp = fn = invalid = correct = 0
    for y, p in zip(truth, predicted):
        if p not in {"PLAN", "OTHER"}:
            invalid += 1
        tp += y == p == "PLAN"
        fp += p == "PLAN" and y != "PLAN"
        fn += y == "PLAN" and p != "PLAN"
        correct += y == p
    precision = tp/(tp+fp) if tp+fp else None
    recall = tp/(tp+fn) if tp+fn else None
    return correct/len(truth), precision, recall, invalid, 5*fp + fn

for name, guesses in runs.items():
    print(name, report(gold, guesses))
changed = [i for i, (a, b) in enumerate(zip(runs["A"], runs["B"])) if a != b]
print("review", changed)
assert report(gold, runs["A"])[-1] == 2
assert report(gold, runs["B"])[-1] == 5
assert report(["PLAN"], ["?"])[1:4] == (None, 0, 1)
```

```text
A (0.75, 1.0, 0.3333333333333333, 0, 2)
B (0.875, 0.75, 1.0, 0, 5)
review [1, 2, 3]
```

## Reading the result

Accuracy improves from six eighths to seven eighths. Recall rises to one. Precision drops to three quarters and the chosen error cost rises from two to five. If the planner is read-only, those costs might be inappropriate. The stakeholder responsible for the application should define them before the comparison.

Inspect changed cases one, two and three using zero-based indices. Two improved and one regressed. This paired view reveals what a single aggregate hides. Invalid outputs must pass a separate gate in this design because a malformed response to a negative case adds no planning error cost.

## Evaluate generated prose

For summaries use a rubric with observable requirements such as inclusion of the changed deadline, absence of invented details and readability for the intended audience. Compare automated judgments with a blinded human sample. Swap answer order when using a pairwise judge. Repeat stochastic requests and preserve the raw evaluation settings.

## Interview questions

### Why keep a frozen test suite?

Continually editing a prompt against the same cases can turn the suite into training data for the author. A separate acceptance set estimates how well the changes transfer.

### Can a high F1 justify deployment?

It summarizes one tradeoff on one sample. Review rare high-cost failures, invalid responses, latency, privacy and slice coverage before deciding.

### What if the model changes during evaluation?

Re-run both prompt versions under the same model revision and settings. Otherwise the difference mixes two interventions and cannot isolate the wording change.

## Revision

Pair the cases, separate invalid output from classification error and report precision, recall, costs and regressions together.
