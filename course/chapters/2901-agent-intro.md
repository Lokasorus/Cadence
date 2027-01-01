{"id": "agent-intro", "p": "ai", "g": "Agentic AI", "title": "Agents", "level": "Beginner", "tags": ["Recognize an agent by how it responds to a changing world", "Foundations"], "prerequisites": "Functions, dictionaries and simple loops", "related": ["llm-function", "rag-agentic"], "sources": {"Russell and Norvig · Artificial Intelligence, A Modern Approach": "https://aima.cs.berkeley.edu/", "Anthropic · Building effective agents": "https://www.anthropic.com/engineering/building-effective-agents", "Wang et al. · Survey on LLM-based autonomous agents": "https://arxiv.org/abs/2308.11432"}, "date": "2027-01-01", "module": "Foundations"}

## Recognize an agent by how it responds to a changing world

A learner wants to finish one useful revision task before the next lecture. A list of suggested tasks might be helpful. But the student may have already mastered the first topic, the second may need more time than remains, and an exercise may fail to load. A system that pursues the goal needs to take those observations into account when deciding what to do next.

In classical AI an agent receives percepts from an environment and selects actions. The rule for choosing an action is its policy. A thermostat is a useful example of a simple reactive policy. An application that uses a language model to interpret a request and select tools can implement a much richer policy. The agent also needs software that maintains state, executes allowed actions and decides when to stop.

## Specify the goal in observable terms

“Help me study” leaves success open to interpretation. For this exercise, success means finding one unmastered topic with a working practice set whose estimated duration fits the remaining time. Opening the practice set is a local read. The tutor should stop after finding a suitable set. It should also stop if it exhausts the catalog or the inspection budget.

Separate what the agent knows from what is true. The catalog advertises durations. Only a check with the practice service reveals availability. Initially the agent has no evidence that any particular set will load. A failed check adds knowledge while consuming time, so a later decision can change even though the original goal stays fixed.

```dot
"Revision goal" -> "Choose next check"
"Choose next check" -> "Inspect practice set"
"Inspect practice set" -> "Update known facts"
"Update known facts" -> "Choose next check"
"Choose next check" -> "Recommend or stop"
```

## Worked example

The student has twelve minutes. Each catalog check consumes one minute. Graphs is already mastered, queues is temporarily offline, trees needs eleven minutes and sorting needs eight. Inspect candidates in catalog order. Recompute the available time after each failed attempt.

## Implementation

Save as `agent-intro.py` and run `python agent-intro.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class SetInfo:
    name: str
    minutes: int

catalog = [SetInfo("graphs", 4), SetInfo("queues", 5),
           SetInfo("trees", 11), SetInfo("sorting", 8)]

def choose(minutes, known, checked):
    for item in catalog:
        if item.name in known or item.name in checked:
            continue
        if item.minutes + 1 <= minutes:
            return item
    return None

def recommend(minutes, known, inspect, max_checks):
    checked = {}
    while len(checked) < max_checks:
        item = choose(minutes, known, checked)
        if item is None:
            return "no fit", checked
        minutes -= 1
        checked[item.name] = inspect(item.name)
        if checked[item.name]:
            return item.name, checked
    return "budget reached", checked

def available(name):
    return name != "queues"

answer, facts = recommend(12, {"graphs"}, available, 3)
print(answer, facts)
assert answer == "sorting" and "trees" not in facts
print(recommend(12, {"graphs"}, available, 1))
print(recommend(4, set(), available, 4))
assert recommend(12, {"graphs"}, lambda _: True, 3)[0] == "queues"
```

```text
sorting {'queues': False, 'sorting': True}
('budget reached', {'queues': False})
('no fit', {})
```

## Reading the result

At the first decision the agent can afford eleven minutes of practice after paying for a check. Queues fails. With eleven minutes left, checking trees would leave only ten minutes. Sorting fits. It is available, and ten minutes remain after the second check. Changing the environment to make queues available changes the result without changing the policy.

The program uses a deterministic rule. A language model could select among topics using free-form learning preferences, while code still enforces the time and action limits. The important design decision is which parts of the choice require interpretation and which can be checked directly.

## Evaluate the behavior

A successful recommendation should fit the measured remaining time and be supported by a positive observation. Count service calls and distinguish a budget stop from proof that nothing fits. Each pass scans up to N records. With B checks, work is bounded by B times N plus service latency. For a large catalog, keep a cursor if earlier rejections remain valid as time decreases.

## Interview questions

### Does an agent need a language model?

A policy can be a simple program, a learned controller or a language model. Language models help when interpreting goals or selecting among actions requires flexible reasoning.

### Why keep a set of checked names?

A failed check otherwise leaves the first candidate eligible forever. Recording outcomes prevents a loop and gives the learner an explanation of what was tried.

### Is a lower number of checks always better?

An agent can minimize checks by immediately giving up. Compare resource use at a fixed success rate and inspect whether the system stopped for a legitimate reason.

## Revision

Define an observable goal, an environment, allowed actions, state and a stopping rule. Test whether a changed observation leads to a sensible changed decision.
