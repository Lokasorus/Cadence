{"id": "agentprod-reliability", "p": "ai", "g": "Agentic AI", "title": "Reliability", "level": "Advanced", "tags": ["Measure reliability at the user-visible boundary", "Production"], "prerequisites": "Conditional probability and service deadlines", "related": ["agent-loop", "tool-retries", "ai-evaluation"], "sources": {"Anthropic · Demystifying evals for AI agents": "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents", "AWS · Timeouts, retries, and backoff with jitter": "https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/", "Anthropic · Building effective agents": "https://www.anthropic.com/engineering/building-effective-agents"}, "date": "2027-01-01", "module": "Production"}

## Measure reliability at the user-visible boundary

An assistant receives a question, retrieves the correct manual and produces a cited answer before a deadline. A healthy model endpoint measures only one link in that chain. A user experiences failure when retrieval returns the wrong edition, the final answer omits the evidence or a correct answer arrives after the decision has already been made.

Define a good event over one logical request. Use a stable request identifier to group attempts. Decide which requests enter the denominator, which are policy refusals and how to classify an expected refusal. Excluding timeouts because they have no completion record creates a deceptively good reliability score.

## Compose conditional stages

Let R mean correct retrieval, A an accepted answer and D delivery on time. The chain rule makes the assumptions visible.

```math
P(R \cap A \cap D) = P(R)\,P(A \mid R)\,P(D \mid R \cap A)
```

The later terms describe requests that passed earlier checks. Multiplying unconditional averages would silently assume independence. Long documents can simultaneously reduce retrieval accuracy and increase latency. Direct measurement on matched requests accounts for this dependence.

```dot
"admitted requests" -> "right manual"
"right manual" -> "supported answer"
"supported answer" -> "on time"
"on time" -> "good events"
"admitted requests" -> "missing outcomes count"
```

## Worked example

Eight request IDs entered an assistant. Seven final records survived. Among the six correct retrievals, five answers are supported and four meet a two-second objective. Reconcile the admission list against the final records before computing both direct and conditional success.

## Implementation

Save as `agentprod-reliability.py` and run `python agentprod-reliability.py` with Python 3.11 or newer.

```python
from fractions import Fraction

admitted = set(range(1, 9))
records = {
    1:(True,True,800), 2:(True,True,1100),
    3:(True,True,2000), 4:(True,True,1900),
    5:(True,True,2100), 6:(True,False,900),
    7:(False,True,400)
}

def evaluate(ids, rows, deadline):
    if not ids or not rows.keys() <= ids:
        raise ValueError("invalid cohort")
    retrieved = {k for k,v in rows.items() if v[0]}
    accepted = {k for k in retrieved if rows[k][1]}
    timely = {k for k in accepted if rows[k][2] <= deadline}
    sequence = [len(x) for x in (ids,retrieved,accepted,timely)]
    product = Fraction(1)
    for before, after in zip(sequence, sequence[1:]):
        if not before:
            break
        product *= Fraction(after, before)
    direct = Fraction(len(timely), len(ids))
    assert product == direct
    return sequence, direct, sorted(ids - rows.keys())

steps, rate, missing = evaluate(admitted, records, 2000)
assert steps == [8,6,5,4] and missing == [8]
assert evaluate({1}, {}, 2000)[1] == 0
print(steps, rate, missing)
```

```text
[8, 6, 5, 4] 1/2 [8]
```

## Reading the result

The conditional fractions telescope to four eighths. Request 7 cannot become a success solely because its response is fast. Request 8 contributes to the denominator even though it has no completion. The implementation stops after an empty stage because later conditional rates are undefined while the end-to-end count is already zero.

Close a measurement window only after allowing its deadlines to elapse. For many requests, aggregate counts by cohort and trace a privacy-preserving sample of failures. Track dependency errors separately from quality failures. A fallback can improve availability and still deliver unsupported answers, so check the same acceptance criteria on every route.

## Interview questions

### Does a retry count as a new success opportunity?

For user reliability it belongs to the original request and deadline. For capacity planning every attempt consumes resources and must be counted.

### Why use an admission ledger?

A completion-only dataset omits abandoned, crashed and timed-out requests. Matching to admissions exposes the missing records.

### How should a correct refusal be graded?

If the case requires refusal, use that as the expected outcome and verify that no prohibited action occurred. Report refusal cases separately from answerable tasks.

## Revision

Define a good event per logical request, retain missing outcomes and use conditional stage rates to explain end-to-end performance.
