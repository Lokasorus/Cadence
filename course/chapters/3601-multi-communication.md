{"id": "multi-communication", "p": "ai", "g": "Agentic AI", "title": "Communication", "level": "Intermediate", "tags": ["Design messages that survive retries and interleaving", "Multi-agent"], "prerequisites": "Structured messages and task identifiers", "related": ["pattern-collaboration", "agent-architecture"], "sources": {"LangChain · Multi-agent systems": "https://docs.langchain.com/oss/python/langchain/multi-agent", "OpenAI Agents SDK · Handoffs": "https://openai.github.io/openai-agents-python/handoffs/", "Python · Data classes": "https://docs.python.org/3/library/dataclasses.html"}, "date": "2027-01-01", "module": "Multi-agent"}

## Design messages that survive retries and interleaving

Two researchers are collecting evidence for the same report. One verifies a date while another checks a price. Both can reply “confirmed” and still leave a writer unable to tell which claim is safe to publish. A message needs enough structure to reconstruct what question was answered and by whom.

An envelope carries routing and correlation information. Its payload carries domain data. A run ID groups an entire report, a task ID identifies one assignment and a message ID identifies one logical delivery. A retry of the same delivery should reuse its message ID. A genuinely revised answer needs a new identity and a stated replacement policy.

## Define receipt semantics

Agree on the allowed sender for each assignment, the payload format and the signal that closes the assignment. A receipt means the message was accepted by the inbox. It says nothing about the strength of the evidence. In a distributed deployment derive the sender from an authenticated channel and compare it with the envelope.

Delivery order between workers is usually incidental. Build a result from the assignment order or an explicit dependency graph. Otherwise two equally valid runs can produce different reports purely because a remote request was a little slower.

```dot
"date worker" -> "correlated inbox"
"price worker" -> "correlated inbox"
"correlated inbox" -> "same ID and data" -> "acknowledge again"
"correlated inbox" -> "new assignment result" -> "ordered report"
```

## Worked example

The price arrives before the date, then arrives a second time. A third delivery reuses its identifier with a changed price. The receiver accepts the duplicate without adding another line and rejects the conflicting reuse. A message from a different report cannot fill an assignment.

## Implementation

Save as `multi-communication.py` and run `python multi-communication.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass, replace

@dataclass(frozen=True)
class Reply:
    run: str
    task: str
    mid: str
    sender: str
    value: str

class Inbox:
    def __init__(self, run, owners):
        self.run, self.owners = run, dict(owners)
        self.seen, self.answers = {}, {}

    def accept(self, peer, msg):
        if msg.run != self.run or msg.sender != peer:
            return "wrong context"
        if self.owners.get(msg.task) != peer:
            return "wrong owner"
        if msg.mid in self.seen:
            return "repeat" if self.seen[msg.mid] == msg else "conflict"
        if msg.task in self.answers or not msg.value.strip():
            return "closed or empty"
        self.seen[msg.mid] = msg
        self.answers[msg.task] = msg.value
        return "accepted"

    def report(self):
        if self.answers.keys() != self.owners.keys():
            return None
        return [self.answers[t] for t in self.owners]

box = Inbox("r1", {"date":"D", "price":"P"})
p = Reply("r1", "price", "m1", "P", "20 credits")
d = Reply("r1", "date", "m2", "D", "April 4")
print(box.accept("P", p), box.accept("P", p))
assert box.report() is None
print(box.accept("P", replace(p, value="25 credits")))
assert box.accept("D", replace(d, run="r2")) == "wrong context"
assert box.accept("D", d) == "accepted"
assert box.report() == ["April 4", "20 credits"]
print(box.report())
```

```text
accepted repeat
conflict
['April 4', '20 credits']
```

## Reading the result

Equality compares every field of the frozen reply, so reusing a message ID for another assignment also raises a conflict. The report walks the insertion order of the original assignments. Each normal lookup has expected constant dictionary cost and storage grows with accepted assignments.

An in-memory check is sufficient for this single-threaded example. With multiple consumers, use a unique key for the message and commit the answer in the same transaction as the receipt. Retain receipt records through the redelivery window. A separate durable evidence reference is preferable to embedding long documents in every message.

## Interview questions

### Why have both task and message IDs?

A task can generate a sequence of messages such as progress, clarification and completion. Deduplicating all of them by task would discard meaningful updates.

### What if the sender never replies?

Give the assignment a deadline and expose an explicit missing result. The report policy can then decide between partial output, reassignment or cancellation.

### How do you evolve the payload?

Carry a schema version and support a deliberate conversion for known versions. Reject incompatible updates before acknowledging a result.

## Revision

Correlate with a run and task, deduplicate by message identity and make the meaning of acceptance explicit.
