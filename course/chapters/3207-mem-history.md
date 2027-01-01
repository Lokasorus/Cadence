{"id": "mem-history", "p": "ai", "g": "Agentic AI", "title": "History", "level": "Intermediate", "tags": ["Rebuild a conversation from ordered events", "Memory"], "prerequisites": "Event ordering, identifiers and stored messages", "related": ["mem-short", "agent-perception", "agent-action"], "sources": {"LangChain · Short-term memory": "https://docs.langchain.com/oss/python/langchain/short-term-memory", "LangGraph · Persistence": "https://docs.langchain.com/oss/python/langgraph/persistence", "Python · Collection types": "https://docs.python.org/3/library/collections.html"}, "date": "2027-01-01", "module": "Memory"}

## Rebuild a conversation from ordered events

A learner opens the same tutoring conversation on two devices. A message is delivered twice, a correction arrives before the message it refers to and an earlier assistant response is removed. Appending text in arrival order would show duplicates and might display a correction in the wrong place.

A conversation history can be represented as a stream of events. Each event records an operation such as adding a message, editing its content or retracting it. A projection applies the operations in a defined order to produce the visible transcript. This separates the order of changes from the order in which messages appear on screen.

## Identify messages and events separately

A message ID refers to one position in the transcript. An event ID refers to one change. Editing a message should preserve the message ID while creating a different event. Redelivery of the same event should have no further effect. Reuse of an event ID with different contents is a conflict.

The exercise assumes a trusted service assigns consecutive sequence numbers within one thread. A missing sequence means the projection may depend on an event that has not arrived. Stop at the first gap and ask for the missing range. This is a deliberate consistency choice. Other applications may show a provisional view with clear indicators of incomplete history.

```dot
"Delivered events" -> "Check event identity"
"Check event identity" -> "Sort within thread"
"Sort within thread" -> "Stop at gap"
"Sort within thread" -> "Apply edits and removals"
"Apply edits and removals" -> "Visible transcript"
```

## Worked example

Four events create two messages, edit the learner's first message and remove an obsolete reply. Deliver them in a scrambled order with one duplicate. Rebuild a partial view before the missing event arrives, then compare the final result with an ordered replay.

## Implementation

Save as `mem-history.py` and run `python mem-history.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass, replace

@dataclass(frozen=True)
class Event:
    seq: int
    key: str
    action: str
    message: str
    text: str = ""

def replay(events):
    unique, ordered = {}, {}
    for e in events:
        if e.seq < 1 or unique.get(e.key, e) != e or ordered.get(e.seq, e) != e:
            raise ValueError("conflicting history")
        unique[e.key] = ordered[e.seq] = e
    visible, created = {}, set()
    for expected, seq in enumerate(sorted(ordered), start=1):
        if expected != seq:
            return list(visible.items()), expected
        e = ordered[seq]
        if e.action == "add" and e.message not in created:
            created.add(e.message)
            visible[e.message] = e.text
        elif e.action == "edit" and e.message in visible:
            visible[e.message] = e.text
        elif e.action == "remove" and e.message in visible:
            del visible[e.message]
        else:
            raise ValueError("invalid transition")
    return list(visible.items()), None

a = Event(1, "a", "add", "m1", "Explain trees")
b = Event(2, "b", "add", "m2", "A tree has nodes")
c = Event(3, "c", "edit", "m1", "Explain binary trees")
d = Event(4, "d", "remove", "m2")
print(replay([a, c, d]))
print(replay([d, c, b, a, b]))
assert replay([d, c, b, a]) == replay([a, b, c, d])
try:
    replay([a, replace(a, text="different")])
except ValueError as err:
    print(err)
```

```text
([('m1', 'Explain trees')], 2)
([('m1', 'Explain binary trees')], None)
conflicting history
```

## Reading the result

The partial replay returns the first visible message and requests sequence two. With every event available, the correction updates the first message in place. Removing the second message leaves only the corrected text. The duplicate of event b never creates another message. The conflicting variant of event a triggers an error.

The sequence check detects internal gaps. It cannot tell whether an unknown suffix is still in transit. A synchronization response can provide a high-water mark for that purpose. Sorting costs O(N log N) for N delivered events. A projection maintained incrementally can apply an already ordered suffix without sorting the complete history.

## Design for privacy and edits

Hiding a removed message in the visible projection leaves earlier event payloads in storage. A deletion requirement must also cover stored text, summaries, indexes and cached prompts. A real conversation needs trusted author roles, thread access checks and a policy for invalidating answers that depended on an edited question.

## Interview questions

### Why not order messages by the device clock?

Clocks can differ and offline clients may deliver old messages late. A trusted per-thread sequence supplies an explicit ordering contract.

### What is the benefit of preserving message identity during an edit?

Replies, annotations and citations can keep pointing to the same logical message while the application separately tracks which revision they saw.

### When is a snapshot useful?

A snapshot at a known sequence can shorten recovery by letting the reader replay only later events. Verify snapshot compatibility and retain enough information for deduplication.

## Revision

Separate the identity of a change from the identity of a message. Replay a contiguous ordered history, detect conflicts and distinguish a hidden message from fully deleted data.
