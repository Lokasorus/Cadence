{"id": "multi-evaluation", "p": "ai", "g": "Agentic AI", "title": "Evaluation", "level": "Advanced", "tags": ["Calibrate the reviewer before trusting its decisions", "Multi-agent"], "prerequisites": "Binary decisions and reference labels", "related": ["multi-supervisors", "pattern-evaluator", "llm-evaluation"], "sources": {"Zheng et al. · Evaluating LLM judges with MT-Bench": "https://arxiv.org/abs/2306.05685", "Anthropic · Demystifying evals for AI agents": "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents", "LangSmith · Evaluation concepts": "https://docs.langchain.com/langsmith/evaluation-concepts"}, "date": "2027-01-01", "module": "Multi-agent"}

## Calibrate the reviewer before trusting its decisions

A reviewer agent accepts or returns a worker's draft. If the reviewer always says yes, it appears efficient on a collection dominated by correct work. Its usefulness depends on the incorrect cases it catches and the good work it blocks. Treat the review decision as a classifier and test it against independently adjudicated examples.

Choose a positive class explicitly. Here positive means a defect is present and the reviewer should flag it. Precision asks how often a flag is justified. Recall asks how many actual defects were flagged. Mixing up the positive class can reverse the interpretation of the dashboard.

## Set the threshold using consequences

A high threshold sends fewer drafts for review but can allow serious defects through. A low threshold increases the queue. Estimate the cost of a missed defect and an unnecessary review, then compare thresholds on a calibration split. Preserve a separate test split for the final estimate. A score used for ranking need not be a calibrated probability.

Include difficult examples that resemble acceptable work. Blind the reviewer to worker identity and randomize presentation order when comparing two drafts. Otherwise surface cues such as length or a familiar agent label can influence the verdict.

```dot
"draft" -> "review score"
"review score" -> "flag or pass"
"independent labels" -> "confusion counts"
"flag or pass" -> "confusion counts" -> "cost at threshold"
```

## Worked example

A synthetic reviewer assigns integer risk scores. The calibration sample includes a subtle defect with score 4 and a correct draft with score 6. Missing a defect costs five units. Sending an acceptable draft to review costs one. Evaluate the chosen threshold once on a different sample.

## Implementation

Save as `multi-evaluation.py` and run `python multi-evaluation.py` with Python 3.11 or newer.

```python
def measure(rows, cutoff):
    tp = fp = fn = tn = 0
    for risk, defect in rows:
        if risk >= cutoff:
            if defect:
                tp += 1
            else:
                fp += 1
        elif defect:
            fn += 1
        else:
            tn += 1
    return {
        "precision": tp/(tp+fp) if tp+fp else None,
        "recall": tp/(tp+fn) if tp+fn else None,
        "cost": 5*fn + fp,
        "counts": (tp, fp, fn, tn)
    }

calibration = [(9,True), (4,True), (6,False), (2,False), (1,False)]
test = [(8,True), (3,True), (5,False), (1,False)]
candidates = [2, 4, 7]
cost = {k: measure(calibration, k)["cost"] for k in candidates}
cutoff = min(cost, key=lambda k: (cost[k], k))
result = measure(test, cutoff)
assert cutoff == 4 and result["counts"] == (1,1,1,1)
assert measure(test, 10)["precision"] is None
print(cost, cutoff)
print(result)
```

```text
{2: 2, 4: 1, 7: 5} 4
{'precision': 0.5, 'recall': 0.5, 'cost': 6, 'counts': (1, 1, 1, 1)}
```

## Reading the result

At threshold 4 the calibration reviewer flags both defects and one acceptable draft. Threshold 7 saves the unnecessary review but misses the subtle defect. On the held-out sample a defect falls below the selected threshold. Both precision and recall are one half. The observed test cost of six illustrates why tuning performance should be reported separately.

This tiny sample teaches measurement mechanics. It cannot estimate a reliable release threshold. Use realistic distributions, confidence intervals and per-category analysis. If false negatives differ in severity, score the actual consequence per case and audit unusually costly failures.

## Interview questions

### Why return an undefined precision for zero flags?

There were no positive predictions to inspect. A zero or perfect score would imply evidence about a decision the reviewer never made.

### Should the same model generate and judge examples?

It can provide a quick diagnostic, but shared blind spots matter. Include independent labels, executable checks and periodic human review.

### What if reviewers disagree with the gold labels?

Inspect the source evidence and rubric. Record ambiguity and correct genuine annotation mistakes before drawing conclusions about model quality.

## Revision

Define the positive class, count misses and false alarms separately, tune on calibration data and reserve fresh cases for evaluation.
