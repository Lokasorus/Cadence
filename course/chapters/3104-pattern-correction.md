{"id": "pattern-correction", "p": "ai", "g": "Agentic AI", "title": "Self-correction", "level": "Intermediate", "tags": ["Repair the current answer against a measurable constraint", "Patterns"], "prerequisites": "Validators, structured responses and retry budgets", "related": ["pattern-reflection", "tool-schema", "prompt-structured"], "sources": {"Madaan et al. · Self-Refine": "https://arxiv.org/abs/2303.17651", "Huang et al. · Limits of self-correction in reasoning": "https://arxiv.org/abs/2310.01798", "Anthropic · Demystifying evals for AI agents": "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents"}, "date": "2027-01-01", "module": "Patterns"}

## Repair the current answer against a measurable constraint

A tutor drafts a practice plan for a thirty-minute break. The requested topics are graphs and queues, but the draft allocates forty minutes and omits queues. Asking the model to “do better” leaves the failure underspecified. A validator can identify the violated conditions and supply actionable feedback for another attempt.

Self-correction revises the current artifact. The system needs a proposal, an evaluation criterion, a revision method and a stop rule. For an objective constraint such as the sum of durations, a small program makes a strong verifier. For clarity or usefulness, a reviewer may need to exercise judgment. Passing a structural test establishes only what that test measures.

## Check all requirements after every change

A repair can introduce a new error. Reducing the duration of one activity may push it below the minimum practice period. Adding a missing topic can exceed the overall time limit. Evaluate the complete proposal on every iteration and keep a record of prior candidates to detect oscillation.

The example uses a deterministic repair function. In a model-based implementation the same compact list of violations can be supplied to a revision prompt alongside the original request. Limit retries and decline infeasible requests early when arithmetic alone proves that the constraints cannot all hold.

```dot
"Draft schedule" -> "Independent validator"
"Independent validator" -> "Accept" [label="valid"]
"Independent validator" -> "List violations"
"List violations" -> "Bounded revision"
"Bounded revision" -> "Independent validator"
```

## Worked example

Allocate at least ten minutes to each requested topic. Exclude unrelated topics and keep the total within thirty minutes. The repair function first fixes coverage, then decreases the longest reducible duration by five minutes at a time. Test a feasible case, an impossible case and a revision component that never changes its output.

## Implementation

Save as `pattern-correction.py` and run `python pattern-correction.py` with Python 3.11 or newer.

```python
def violations(plan, required, budget):
    errors = []
    if set(plan) != set(required):
        errors.append("coverage")
    if any(type(m) is not int or m < 10 for m in plan.values()):
        errors.append("duration")
    elif sum(plan.values()) > budget:
        errors.append("total")
    return errors

def repair(plan, required, errors):
    if "coverage" in errors or "duration" in errors:
        return {k: max(10, plan[k]) if type(plan.get(k)) is int else 10
                for k in required}
    key = max(plan, key=plan.get)
    return {**plan, key: max(10, plan[key]-5)}

def revise(initial, required, budget, improve, rounds=6):
    if 10 * len(set(required)) > budget:
        return "infeasible", []
    plan, seen, log = dict(initial), set(), []
    for i in range(rounds + 1):
        errors = violations(plan, required, budget)
        log.append((dict(plan), errors))
        if not errors:
            return "valid", log
        key = tuple(sorted(plan.items()))
        if key in seen:
            return "stalled", log
        if i == rounds:
            return "limit", log
        seen.add(key)
        plan = improve(plan, required, errors)

topics = ["graphs", "queues"]
draft = {"graphs": 30, "sorting": 10}
status, log = revise(draft, topics, 30, repair)
for entry in log:
    print(entry)
assert status == "valid" and log[-1][0] == {"graphs": 20, "queues": 10}
print(revise(draft, topics, 15, repair)[0])
print(revise(draft, topics, 30, lambda p, *_: p)[0])
assert revise(draft, topics, 30, repair, 1)[0] == "limit"
```

```text
({'graphs': 30, 'sorting': 10}, ['coverage', 'total'])
({'graphs': 30, 'queues': 10}, ['total'])
({'graphs': 25, 'queues': 10}, ['total'])
({'graphs': 20, 'queues': 10}, [])
infeasible
stalled
```

## Reading the result

The first pass reports coverage and total. Replacing sorting with queues repairs the topic list but leaves the total at forty. Two further revisions shorten graphs to twenty minutes. The validator accepts only after both constraints hold. Fifteen minutes cannot cover two ten-minute minimums, so that case exits before drafting. An unchanged invalid plan triggers the repetition check.

The input contract assumes topic names and scalar duration fields. Validate the outer shape before handing arbitrary model output to the repair loop. A large plan could use direct allocation instead of repeated five-minute reductions. With N activities and R attempts, sorting the candidate fingerprints costs about R times N log N, plus the revision cost.

## Decide whether correction helped

Compare initial and final pass rates. Track how often a valid answer was damaged, how often the loop stopped without success and how much additional time the repairs consumed. For the study example, ask a learner whether the final allocation is useful. A schedule can obey the clock and still spend too little time on the difficult topic.

## Interview questions

### Why use an independent verifier?

The generating component can repeat its own misunderstanding. A separate arithmetic check evaluates the actual durations regardless of how confidently the draft describes them.

### Can correction eliminate every error?

It can only target errors the feedback process detects and the revision method can repair. Factual correctness, usefulness and feasibility may need separate checks.

### Why keep a limit if repeated candidates are detected?

A model can produce a long sequence of different invalid candidates. A repetition check catches cycles while a budget bounds novel failures.

## Revision

State measurable requirements, return precise feedback and verify the whole revised artifact. Stop on success, impossibility, repeated work or exhausted budget.
