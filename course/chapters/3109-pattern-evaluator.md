{"id": "pattern-evaluator", "p": "ai", "g": "Agentic AI", "title": "Evaluator-optimizer", "level": "Advanced", "tags": ["Improve a draft with a separate evaluator", "Patterns"], "prerequisites": "Scoring rubrics, iteration budgets and validation", "related": ["pattern-correction", "agent-feedback", "prompt-eval"], "sources": {"Anthropic · Building effective agents": "https://www.anthropic.com/engineering/building-effective-agents", "Zheng et al. · Evaluating LLM judges with MT-Bench": "https://arxiv.org/abs/2306.05685", "LangSmith · Evaluation concepts": "https://docs.langchain.com/langsmith/evaluation-concepts"}, "date": "2027-01-01", "module": "Patterns"}

## Improve a draft with a separate evaluator

A study card should define a term, include a short example and cite supporting evidence. A generator may optimize for fluency and miss the citation. An evaluator can inspect the draft against an explicit rubric, identify what is missing and request a targeted revision. The generator and evaluator exchange an artifact and feedback until the output passes or the budget runs out.

This arrangement is valuable when an initial draft is relatively easy to produce and a reviewer can describe how to improve it. A testable rubric is crucial. “Make this better” gives little guidance. “The example is unsupported by the cited passage” identifies a defect the optimizer can address.

## Protect the best candidate

Scores can drop after revision. A writer shortening an answer may remove evidence. Keep the highest-quality valid candidate seen so far, and distinguish mandatory gates from preferences. In this exercise a citation must match the evidence and the definition must be correct. A shorter answer earns a style point only after those gates pass.

If a learned judge is used, compare its decisions with independent human labels. Check whether answer position, length or writing style systematically changes the verdict. Reversing the order of two candidates can expose a position preference. A high judge score is useful only to the extent that it predicts the intended outcome.

```dot
"Generator" -> "Candidate"
"Candidate" -> "Evidence gates"
"Evidence gates" -> "Rubric feedback"
"Rubric feedback" -> "Generator"
"Evidence gates" -> "Keep best passing draft"
"Keep best passing draft" -> "Publish or review"
```

## Worked example

Use one verified source record for queues. A fixture generator emits a draft without a citation, a supported but long answer, a short unsupported revision and a final supported card. Evaluate all four. Then shorten the budget to show why the last attempt is an unreliable fallback.

## Implementation

Save as `pattern-evaluator.py` and run `python pattern-evaluator.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Card:
    definition: str
    example: str
    citation: str

source = {"Q1": ("First in first out", {"Checkout line", "People waiting at a ticket counter"})}

def evaluate(card):
    facts = source.get(card.citation)
    if facts is None:
        return -1, "provide source"
    if card.definition != facts[0] or card.example not in facts[1]:
        return -1, "restore evidence"
    words = len((card.definition + " " + card.example).split())
    return (2, "accept") if words <= 8 else (1, "shorten example")

def generate(feedback):
    return {
        "start": Card("First in first out", "Checkout line", ""),
        "provide source": Card("First in first out", "People waiting at a ticket counter", "Q1"),
        "shorten example": Card("Last in first out", "Checkout line", "Q1"),
        "restore evidence": Card("First in first out", "Checkout line", "Q1")
    }[feedback]

def optimize(limit):
    best, top, feedback, history = None, -1, "start", []
    for _ in range(limit):
        candidate = generate(feedback)
        score, feedback = evaluate(candidate)
        history.append((score, feedback))
        if score > top:
            best, top = candidate, score
        if feedback == "accept":
            break
    return best, history

best, trace = optimize(4)
print(trace)
print(best)
previous, _ = optimize(3)
assert evaluate(previous)[0] == 1
assert optimize(1)[0] is None
```

```text
[(-1, 'provide source'), (1, 'shorten example'), (-1, 'restore evidence'), (2, 'accept')]
Card(definition='First in first out', example='Checkout line', citation='Q1')
```

## Reading the result

The first draft has no source and cannot compete. The second passes the evidence gates and earns one point. The third is shorter but states the wrong ordering rule. Its negative score keeps the longer valid draft in first place. The fourth earns both points. With a three-attempt limit, the controller retains the second draft. With one attempt it has nothing valid to return.

This evaluator uses exact matches against a tiny approved corpus. It rejects correct paraphrases and is suitable for demonstrating control flow. An open-ended writing product needs a more tolerant evaluator, calibrated thresholds and a review path for disputed factual claims.

## Decide when to stop optimizing

Measure quality gains per extra generation and evaluation call. If the rubric repeatedly requests the same correction, inspect the generator or its context before spending more. Cap cost and elapsed time separately. When a mandatory gate fails on every candidate, show an explicit review state rather than silently releasing the least bad answer.

## Interview questions

### Why separate hard requirements from a weighted score?

A high style score could otherwise compensate for a false claim. Treat factual support as an eligibility condition before comparing preferences.

### Can one model play both roles?

It can use separate prompts and contexts, but shared mistakes may persist. Independent checks and human calibration help reveal correlated errors.

### What evidence shows that the loop is worthwhile?

Compare the best verified answer against the first draft on held-out tasks. Include human preference, factual support, extra latency and cost.

## Revision

Give the evaluator a concrete rubric, preserve valid candidates across regressions and budget the improvement loop. Test whether the judge agrees with the intended readers.
