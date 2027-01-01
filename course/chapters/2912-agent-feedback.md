{"id": "agent-feedback", "p": "ai", "g": "Agentic AI", "title": "Feedback", "level": "Intermediate", "tags": ["Use feedback to improve a choice without counting it twice", "Foundations"], "prerequisites": "Measurements, event identifiers and comparative evaluation", "related": ["agent-observation", "agent-decisions", "ai-evaluation"], "sources": {"Anthropic · Demystifying evals for AI agents": "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents", "Shinn et al. · Reflexion": "https://arxiv.org/abs/2303.11366", "Gymnasium · Environment API": "https://gymnasium.farama.org/api/env/"}, "date": "2027-01-01", "module": "Foundations"}

## Use feedback to improve a choice without counting it twice

A student asks for a hint, marks it helpful, then struggles with the same concept the next day. The immediate rating measures satisfaction. A later independent attempt provides evidence about retention. Both are observations, but they answer different questions about the tutor's behavior.

Feedback is information interpreted relative to an objective. It can guide the next action within a session, change a stored preference or provide a training example for later review. These are different update mechanisms. Correcting the next answer by supplying a reviewer comment in context leaves the underlying model weights unchanged.

## Attribute an outcome to the right decision

Suppose the application compares two forms of help. Each practice attempt receives a stable ID and records which form the learner saw. A delayed follow-up should update the original attempt. Mobile clients may resend the same outcome after disconnection, so counting incoming messages directly can inflate the apparent success rate.

Keep the number of resolved attempts alongside the number of eligible attempts. A high score with many missing follow-ups can be misleading. Some learners may skip a later activity precisely because they found the topic difficult. Recording the coverage makes that uncertainty visible.

```dot
"Help given" -> "Attempt ID"
"Attempt ID" -> "Later outcome"
"Later outcome" -> "Match and deduplicate"
"Match and deduplicate" -> "Success and coverage"
"Success and coverage" -> "Review next policy"
```

## Worked example

The tutor offers hints on three attempts and worked examples on two. Two hint outcomes have arrived. One success is delivered repeatedly. Only one example has a follow-up. Compute the observed success fraction and the range of possible success rates if all unresolved outcomes eventually become known.

## Implementation

Save as `agent-feedback.py` and run `python agent-feedback.py` with Python 3.11 or newer.

```python
from collections import defaultdict

attempts = {1: "hint", 2: "hint", 3: "hint", 4: "example", 5: "example"}
results = {}

def record(attempt, success):
    if attempt not in attempts or type(success) is not bool:
        raise ValueError("unmatched feedback")
    if attempt in results:
        if results[attempt] != success:
            raise ValueError("conflicting feedback")
        return False
    results[attempt] = success
    return True

def summarize():
    by_kind = defaultdict(list)
    for attempt, kind in attempts.items():
        by_kind[kind].append(results.get(attempt))
    for kind, outcomes in sorted(by_kind.items()):
        resolved = [x for x in outcomes if x is not None]
        n, m, wins = len(outcomes), len(resolved), sum(resolved)
        rate = f"{wins/m:.2f}" if m else "unknown"
        low, high = wins/n, (wins+n-m)/n
        print(kind, "observed", rate, "coverage", f"{m}/{n}",
              "possible", f"{low:.2f}", f"{high:.2f}")

for item in [(1, True), (1, True), (2, False), (4, True)]:
    record(*item)
summarize()
assert len(results) == 3
try:
    record(2, True)
except ValueError as err:
    print(err)
assert results[2] is False
```

```text
example observed 1.00 coverage 1/2 possible 0.50 1.00
hint observed 0.50 coverage 2/3 possible 0.33 0.67
conflicting feedback
```

## Reading the result

The example group shows one success out of one observation. Its full-group rate could be one half or one. Hints have one success out of two observations and one missing follow-up, giving a full-group range from one third to two thirds. The ranges overlap. These are logical bounds for the recorded attempts, not statistical confidence intervals for future students.

The duplicate message for attempt one has no effect. The later conflict for attempt two is explicitly rejected. A production correction mechanism would preserve the original and corrected values, reviewer identity and reason. The dictionary uses space proportional to the number of attempts and supports average constant-time updates.

## Close the loop carefully

The tutor may have assigned worked examples to harder problems. The two groups would then differ even before the intervention. Use comparable tasks, sufficient samples and an appropriate evaluation design before changing the default. Keep feedback from one learner scoped to their experience unless there is a clear basis for using it more broadly.

## Interview questions

### Why separate feedback from ordinary observations?

An observation describes what happened. Feedback connects that event to how well the action served a defined objective. A completed request can still produce an unhelpful answer.

### Can a missing outcome count as failure?

Only if the evaluation defines noncompletion itself as failure. When measuring later correctness, absent evidence should remain visible as unresolved.

### Could positive feedback make behavior worse?

Optimizing for immediate approval may favor giving answers away when the aim is independent practice. Pair satisfaction measures with a later outcome relevant to learning.

## Revision

Attach feedback to a specific decision, deduplicate updates, expose missing outcomes and choose a signal that matches the intended learning objective.
