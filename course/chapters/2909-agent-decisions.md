{"id": "agent-decisions", "p": "ai", "g": "Agentic AI", "title": "Decision making", "level": "Intermediate", "tags": ["Choose an action when the outcome is uncertain", "Foundations"], "prerequisites": "Probability, weighted averages and action constraints", "related": ["agent-planning", "agent-autonomy", "gen-probability"], "sources": {"Poole and Mackworth · Planning with uncertainty": "https://artint.info/3e/html/ArtInt3e.Ch12.html", "Russell and Norvig · Artificial Intelligence, A Modern Approach": "https://aima.cs.berkeley.edu/", "NIST · Risk management framework": "https://www.nist.gov/itl/ai-risk-management-framework"}, "date": "2027-01-01", "module": "Foundations"}

## Choose an action when the outcome is uncertain

A tutor can suggest a short hint or a worked example. A hint takes little time and works well for a learner who is almost ready. An example takes longer but may be more helpful when the learner is stuck. A fixed preference for either response ignores the current evidence and the time available.

Decision making turns a state estimate into a choice. A useful first pass separates feasibility from preference. Eliminate actions that exceed the remaining time, violate permissions or lack required inputs. Compare the expected value of the remaining choices. Keeping constraints separate prevents a very attractive estimate from making a forbidden action appear acceptable.

## Calculate expected utility

Suppose a useful explanation earns ten units of value, a confusing explanation loses two and each minute costs one. If p is the probability of a useful explanation and t is the duration, the expected utility under this deliberately simple model is

```math
U(p,t)=10p-2(1-p)-t=12p-2-t
```

The units encode a design preference. They have no universal meaning. If a misleading suggestion has serious consequences, the acceptable actions and loss function would need a separate review. Here the student can always choose to pause for zero utility.

The probabilities are hypothetical estimates from prior practice. Do not treat a language model's confident wording as a calibrated estimate of learning success. A deployed assistant needs outcome measurements and a way to recognize unfamiliar situations.

```dot
"Available actions" -> "Apply time and permission rules"
"Apply time and permission rules" -> "Estimate outcomes"
"Estimate outcomes" -> "Score feasible actions"
"Score feasible actions" -> "Select best or pause"
```

## Worked example

A one-minute hint succeeds with probability 0.55. A four-minute worked example succeeds with probability 0.90. The hint scores 3.6 and the example scores 4.8. Shorten the available time to three minutes. Then consider an unfamiliar case where both estimates are low. Use exact rational numbers to make ties reproducible.

## Implementation

Save as `agent-decisions.py` and run `python agent-decisions.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass
from fractions import Fraction

@dataclass(frozen=True)
class Option:
    name: str
    minutes: int
    probability: Fraction

def utility(option):
    if not 0 <= option.probability <= 1 or option.minutes < 0:
        raise ValueError("invalid estimate")
    return 12 * option.probability - 2 - option.minutes

def choose(options, allowed, minutes):
    ranked = [(Fraction(0), 0, "pause")]
    for item in options:
        if item.name in allowed and item.minutes <= minutes:
            ranked.append((utility(item), item.minutes, item.name))
    score, duration, name = min(ranked, key=lambda row: (-row[0], row[1], row[2]))
    return name, float(score)

choices = [Option("hint", 1, Fraction("0.55")),
           Option("example", 4, Fraction("0.90"))]
both = {"hint", "example"}
print(choose(choices, both, 5))
print(choose(choices, both, 3))
print(choose([Option("hint", 1, Fraction("0.10"))], both, 5))
assert choose(choices, {"hint"}, 5)[0] == "hint"
tie = [choices[0], Option("example", 4, Fraction("0.80"))]
assert choose(tie, both, 5)[0] == "hint"
```

```text
('example', 4.8)
('hint', 3.6)
('pause', 0.0)
```

## Reading the result

The longer example wins with five minutes available. At three minutes the feasibility pass excludes it. The low-probability hint has negative expected utility, so pausing is preferable. The example must improve the success probability by more than three divided by twelve to justify its additional three minutes. At exactly that improvement, the tie rule favors the shorter action.

## Test the decision rule

Vary each estimate over a plausible interval. If small errors repeatedly flip the choice, consider collecting another observation or offering the student a choice. Log which alternatives were feasible before looking at the selected action. This helps distinguish policy mistakes from estimation errors.

This one-step score ignores how an answer changes future learning. A worked example may improve immediate completion while reducing independent practice. A longer-horizon policy would evaluate later performance as well. The program scans the list once and stores feasible options. It can use constant additional space by maintaining only the best candidate.

## Interview questions

### Why include pause explicitly?

Without a safe baseline the procedure always selects something, even when every available intervention has negative expected value.

### How can a policy be wrong even with accurate probabilities?

The chosen outcome might reward immediate completion when the real objective is retention. Costs, constraints and time horizon determine how probabilities translate into decisions.

### Should uncertainty always trigger another question?

Asking consumes time and may interrupt the learner. Estimate whether the answer could change the choice enough to justify that cost.

## Revision

Filter infeasible actions first. Compare explicit outcome values, include an option to stop and test how sensitive the decision is to uncertain estimates.
