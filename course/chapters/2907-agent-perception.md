{"id": "agent-perception", "p": "ai", "g": "Agentic AI", "title": "Perception", "level": "Intermediate", "tags": ["Turn noisy inputs into a useful state estimate", "Foundations"], "prerequisites": "Events, timestamps and structured state", "related": ["agent-architecture", "prompt-context", "ai-records"], "sources": {"Russell and Norvig · Artificial Intelligence, A Modern Approach": "https://aima.cs.berkeley.edu/", "Gymnasium · Environment API": "https://gymnasium.farama.org/api/env/", "Anthropic · Effective context engineering": "https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents"}, "date": "2027-01-01", "module": "Foundations"}

## Turn noisy inputs into a useful state estimate

A learner completes a lesson offline on a phone. A laptop sends an older progress update a minute later. An assistant that simply accepts the last message to arrive may tell the learner to repeat a completed lesson. The input stream is observable. The learner's current state must be inferred from those inputs and their reliability.

Perception is the process of turning incoming signals into facts the decision component can use. A signal could be a typed message, a calendar interval or a model's interpretation of a screenshot. It has a source, a time or revision, and a meaning defined by its producer. The policy needs to know which of those facts are current and which remain uncertain.

## Define an ordering contract

Assume a progress service assigns increasing revisions per lesson. Two events for the same lesson can be compared using their revisions even when network delivery reorders them. Revisions for different lessons have independent meaning. A single global maximum would discard valid information about quieter topics.

If the same revision carries two different values, the inputs violate the contract. Mark that lesson uncertain until a trusted newer update arrives. A missing record is also distinct from a record reporting zero progress. A tutor can ask for a fresh reading in either case without overwriting the learner's work.

```dot
"Raw progress events" -> "Validate fields"
"Validate fields" -> "Compare lesson revision"
"Compare lesson revision" -> "Ignore older data"
"Compare lesson revision" -> "Flag disagreement"
"Compare lesson revision" -> "Current lesson view"
```

## Worked example

Process an event stream containing an old update, an exact duplicate, a conflicting update, an out-of-range percentage and a correction. Keep the latest revision and the set of distinct reported values at that revision. Compare the result with a reversed delivery order.

## Implementation

Save as `agent-perception.py` and run `python agent-perception.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Event:
    topic: str
    rev: int
    percent: int

class View:
    def __init__(self):
        self.rows = {}

    def receive(self, event):
        if not isinstance(event.topic, str) or not event.topic.strip():
            return "invalid"
        if type(event.rev) is not int or event.rev < 1:
            return "invalid"
        if type(event.percent) is not int or not 0 <= event.percent <= 100:
            return "invalid"
        rev, values = self.rows.get(event.topic, (0, set()))
        if event.rev < rev:
            return "old"
        if event.rev > rev:
            values = set()
        values.add(event.percent)
        self.rows[event.topic] = (event.rev, values)
        return "conflict" if len(values) > 1 else "known"

    def read(self, topic):
        _, values = self.rows.get(topic, (0, set()))
        return next(iter(values)) if len(values) == 1 else None

events = [Event("graphs", 4, 100), Event("graphs", 2, 20),
          Event("trees", 1, 0), Event("graphs", 4, 100),
          Event("graphs", 4, 80), Event("graphs", 5, 110),
          Event("graphs", 6, 100)]
view = View()
for event in events:
    print(view.receive(event), view.read(event.topic))
other = View()
for event in reversed(events):
    other.receive(event)
assert other.rows == view.rows
assert view.read("trees") == 0 and view.read("queues") is None
```

```text
known 100
old 100
known 0
known 100
conflict None
invalid None
known 100
```

## Reading the result

The first graphs update reaches 100 percent. Revision two cannot undo revision four. The duplicate leaves a single value. The disagreement at revision four makes the reading unknown. Invalid revision five contributes no evidence. Revision six finally restores a known value. The first trees event is retained even though graphs already has a higher revision.

The update rule keeps the maximum valid revision and unions the values when the revision is tied. The maximum and set union give the same result across delivery orders. That property makes replay useful after a disconnection. The number of values per topic is bounded by 101 because the accepted domain is integral percentages.

## Apply perception to model inputs

An image reader may report a plausible percentage without a revision. Keep it as a separate tentative observation. It cannot supersede versioned progress without a defined reconciliation rule. Present compact facts and their status to the model, retaining richer event details only for review under an appropriate retention policy.

## Interview questions

### Why avoid using the time of arrival?

Retries and offline delivery can delay an older event. The service's logical revision describes the order of updates within its own scope.

### Should the largest percentage always win?

A learner may reset a topic or correct a mistaken completion. An authorized newer revision can legitimately lower progress.

### How can you test a perception layer?

Replay permutations, duplicates and malformed records. Compare the resulting view, including unknown values, against an independently specified expected state.

## Revision

Validate observations before planning. Track provenance and ordering at the right scope and preserve uncertainty when the sources disagree.
