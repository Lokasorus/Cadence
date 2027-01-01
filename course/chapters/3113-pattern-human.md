{"id": "pattern-human", "p": "ai", "g": "Agentic AI", "title": "Human in the loop", "level": "Intermediate", "tags": ["Pause for judgment where a user can resolve ambiguity", "Patterns"], "prerequisites": "Review gates, state transitions and feedback", "related": ["tool-approval", "checkpoint", "agent-feedback"], "sources": {"LangChain · Human review": "https://docs.langchain.com/oss/python/langchain/human-in-the-loop", "LangGraph · Interrupts": "https://docs.langchain.com/oss/python/langgraph/interrupts", "Anthropic · Building effective agents": "https://www.anthropic.com/engineering/building-effective-agents"}, "date": "2027-01-01", "module": "Patterns"}

## Pause for judgment where a user can resolve ambiguity

A student asks an assistant to turn a reading list into a weekend schedule. Two articles have the same title. One is a short introduction and the other assumes advanced mathematics. The assistant has enough information to identify the ambiguity, but only the learner knows which article their instructor meant.

A human-in-the-loop workflow gives the person a role in an otherwise automated process. That role might be selecting a source, correcting a draft, reviewing disputed evidence or authorizing an effect. The best intervention is often a narrow decision that allows the rest of the workflow to proceed with less uncertainty.

## Choose the point of intervention

Ask after gathering the facts needed to explain the choice and before spending resources on a potentially wrong branch. Present the important differences and allow an explicit decline. A question that simply asks “Is this correct?” forces the reviewer to reconstruct the whole problem. A comparison showing level, time and source lets the learner resolve the relevant uncertainty.

A pending review needs a stable request identity and a saved state. When the answer arrives, check that it belongs to the pending question and refers to a current option. An answer to an earlier question must never silently resolve a later one. Preserve completed preparation so the learner can respond without starting over.

```dot
"Resolve reading title" -> "One match"
"Resolve reading title" -> "Several matches"
"One match" -> "Prepare schedule"
"Several matches" -> "Pause with options"
"Pause with options" -> "Validate selection"
"Validate selection" -> "Prepare schedule"
"Validate selection" -> "Decline or refresh"
```

## Worked example

Resolve two readings called Attention. The first takes fifteen minutes and the second takes forty. The reader has a thirty-minute block. Pause with both choices and show the time consequence of each one. Check a reply against an outdated catalog revision and a duplicate reply against the same question.

## Implementation

Save as `pattern-human.py` and run `python pattern-human.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Reading:
    key: str
    title: str
    level: str
    minutes: int

@dataclass(frozen=True)
class Review:
    key: str
    revision: int
    choices: tuple
    available: int

items = (Reading("a", "Attention", "intro", 15),
         Reading("b", "Attention", "advanced", 40))
closed = {}

def schedule(item, minutes):
    gap = minutes - item.minutes
    return (item.key, "fits" if gap >= 0 else f"need {-gap} more minutes")

def start(key, title, catalog, revision, minutes):
    matches = tuple(x for x in catalog if x.title == title)
    if not matches:
        return "no match"
    if len(matches) == 1:
        return schedule(matches[0], minutes)
    return Review(key, revision, matches, minutes)

def resume(review, reply_id, selected, revision):
    if review.key != reply_id:
        return "wrong question"
    if reply_id in closed:
        return closed[reply_id]
    if review.revision != revision:
        return "refresh options"
    choices = {x.key: x for x in review.choices}
    if selected is None:
        result = "declined"
    elif selected not in choices:
        return "unknown option"
    else:
        result = schedule(choices[selected], review.available)
    closed[reply_id] = result
    return result

pending = start("r1", "Attention", items, 7, 30)
for item in pending.choices:
    print(item.level, item.minutes, schedule(item, pending.available))
print(resume(pending, "r1", "b", 8))
fresh = start("r2", "Attention", items, 8, 30)
assert resume(fresh, "r1", "b", 8) == "wrong question"
print(resume(fresh, "r2", "a", 8))
assert resume(fresh, "r2", "a", 8) == ("a", "fits")
```

```text
intro 15 ('a', 'fits')
advanced 40 ('b', 'need 10 more minutes')
refresh options
('a', 'fits')
```

## Reading the result

The advanced lesson exceeds the block by ten minutes. The first reply arrives against revision eight, so the workflow asks for refreshed options. The new question receives a new identifier. A response carrying the previous identifier cannot resolve it. The valid selection produces a schedule recommendation, and repeated delivery returns the original outcome.

The program assumes that the host supplies a trusted current revision and a review belonging to the signed-in learner. It stores responses in memory and produces a recommendation only. A durable system needs persistent pending records, reviewer checks, expiry and an atomic transition to resolved. A separate approval is appropriate if a later stage writes a calendar event.

## Measure the value of review

Track how often intervention changes the selected option, how long requests wait and whether reviewers have enough information. An excessive number of low-value prompts can cause inattentive approvals. A low intervention rate may also hide mistakes if the system rarely recognizes uncertainty. Evaluate both missed ambiguity and unnecessary interruptions.

## Interview questions

### How is clarification different from approval?

Clarification supplies missing intent or information. Approval authorizes a particular proposed effect. Selecting a reading need not authorize a calendar change.

### What happens if the learner never replies?

Keep the request visibly pending until its expiry, then stop or archive it according to the application's policy. Silence supplies no selection.

### Could the assistant always choose the shorter reading?

That optimizes time while ignoring the learner's intended source. A default is appropriate only when the user has already delegated that choice under clear conditions.

## Revision

Prepare the relevant options, pause before an uncertain commitment and match a reply to the exact question. Keep unresolved and declined outcomes distinct.
