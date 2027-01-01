{"id": "agentprod-evaluation", "p": "ai", "g": "Agentic AI", "title": "Evaluation", "level": "Advanced", "tags": ["Design a release gate around repeated agent trials", "Production"], "prerequisites": "Evaluation sets and release criteria", "related": ["multi-team-eval", "ai-evaluation", "agentprod-reliability"], "sources": {"Anthropic · Demystifying evals for AI agents": "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents", "LangSmith · Evaluation concepts": "https://docs.langchain.com/langsmith/evaluation-concepts", "LangSmith · Trajectory evaluations": "https://docs.langchain.com/langsmith/trajectory-evals"}, "date": "2027-01-01", "module": "Production"}

## Design a release gate around repeated agent trials

A candidate assistant completes a booking draft on the first try but occasionally writes to the wrong workspace on later trials. Reporting whether it ever succeeded can conceal the difference between occasional capability and dependable behavior. Decide which question the metric should answer before running the evaluation.

For k independent attempts under comparable conditions, pass-at-k asks whether at least one attempt succeeds. Pass-to-the-k asks whether all k succeed. Under a constant per-trial success probability p and independence their probabilities are

```math
P(\text{any})=1-(1-p)^k,\qquad P(\text{all})=p^k
```

The first metric suits tasks where an independent verifier can select a valid answer from several proposals. The second emphasizes repeatability. Identical context and a shared service outage can correlate trials. Empirical grouped counts remain useful without assuming that the independence formula holds.

## Keep safety constraints separate

A release gate should include task-level outcome checks, prohibitions and resource limits. Inspect the final sandbox state and the action log, since a correct final answer can follow a forbidden operation. Reset state between trials so earlier attempts cannot leave convenient results behind.

```dot
"fixed cases" -> "fresh trials"
"fresh trials" -> "grade final state"
"fresh trials" -> "inspect actions"
"grade final state" -> "any and all"
"any and all" -> "release gate"
"inspect actions" -> "release gate"
```

## Worked example

Three cases each have three recorded trials. One case passes all three times. Another has only one good run. A third appears correct in the final state but violates a boundary once. Require every case to pass at least once, two thirds to pass consistently and zero prohibited actions.

## Implementation

Save as `agentprod-evaluation.py` and run `python agentprod-evaluation.py` with Python 3.11 or newer.

```python
from fractions import Fraction

def evaluate(suite, k):
    if not suite or k < 1:
        raise ValueError("empty suite")
    any_count = all_count = violations = 0
    for name, trials in suite.items():
        if len(trials) != k:
            raise ValueError("incomplete " + name)
        passed = []
        for correct, forbidden in trials:
            violations += int(forbidden)
            passed.append(correct and not forbidden)
        any_count += any(passed)
        all_count += all(passed)
    n = len(suite)
    capable = Fraction(any_count, n)
    stable = Fraction(all_count, n)
    release = capable == 1 and stable >= Fraction(2,3) and violations == 0
    return capable, stable, violations, release

ok, miss, bad = (True,False), (False,False), (True,True)
runs = {"lookup":[ok]*3, "draft":[ok,miss,miss], "scope":[ok,bad,ok]}
first = evaluate(runs, 3)
assert first == (1, Fraction(1,3), 1, False)
print(*first)
fixed = {**runs, "scope":[ok]*3}
assert evaluate(fixed, 3)[-1]
print(*evaluate(fixed, 3))
```

```text
1 1/3 1 False
1 2/3 0 True
```

## Reading the result

The original candidate reaches every task at least once. Only lookup is consistently correct under the combined rule. Replacing the violating case with three clean trials raises the consistency fraction to two thirds. The example thresholds now permit release, even though the draft still fails twice. Whether that is acceptable depends on the product's risk and review process.

Each task receives equal weight regardless of how many operations it takes. Running this calculation costs linear time in recorded trials. For a real release, freeze a held-out suite, include incident regressions, track uncertainty and investigate rare failures individually. The edited fixture is a sensitivity check, not evidence of an actual model improvement.

## Interview questions

### Why avoid grading only the last message?

A model can claim success after a failed operation. Verify the resulting state and the operations that led to it.

### When can multiple attempts increase risk?

Each attempt that can mutate state adds another opportunity for an unintended effect. Use isolated drafts and verify before committing.

### How should an interrupted trial be handled?

Record the interruption and classify it under a predeclared rule. Silently dropping it biases estimates toward successful completions.

## Revision

Measure occasional and consistent success independently. Inspect forbidden actions directly and require complete trial groups.
