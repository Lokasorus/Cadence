{"id": "capstone-support", "p": "ai", "g": "Agentic AI", "title": "Customer support", "level": "Advanced", "tags": ["Build a support router that keeps private notes out of replies", "Projects"], "prerequisites": "Classification, permissions and escalation", "related": ["pattern-routing", "multi-delegation", "agentprod-permissions"], "sources": {"OpenAI Agents SDK · Handoffs": "https://openai.github.io/openai-agents-python/handoffs/", "OpenAI · Safety for agent workflows": "https://platform.openai.com/docs/guides/agent-builder-safety", "OWASP · Authorization guidance": "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html"}, "date": "2027-01-01", "module": "Projects"}

## Build a support router that keeps private notes out of replies

A course help desk receives questions about navigation, account-specific tickets and changes that require staff review. A useful assistant should answer public questions directly, retrieve only the requester's records and prepare a minimal handoff when it lacks authority. It should never promise that a staff action has already happened.

Model the workflow as a router with three possible destinations. Public guidance uses a reviewed catalogue. Ticket lookup uses an authenticated account scoped by the application. Escalation produces a local review packet. The router's confidence about intent never expands the permissions of a destination.

## Resolve ambiguity before taking action

A single message can mention both a ticket and an account change. Forcing a single best label can discard part of the problem. Ask for clarification when requests overlap or the ticket identifier is missing. Limit the information in a clarification so an unauthorized user cannot learn whether a private ticket exists.

A staff handoff needs a stable case reference, a reason and a restricted view of the relevant evidence. Sending the whole transcript can expose unrelated data. The receiving team should be able to reconstruct the authorized case from its reference.

```dot
"question" -> "intent set"
"intent set" -> "public article"
"intent set" -> "scoped lookup"
"intent set" -> "review packet"
"intent set" -> "clarify" [label="ambiguous"]
"scoped lookup" -> "public status only"
```

## Worked example

A deterministic router handles a deliberately small vocabulary. The ticket store includes private notes so the test can verify they never appear in the answer. A synthetic account-change request creates a local review packet with no external notification. Repeating the same case does not duplicate the packet.

## Implementation

Save as `capstone-support.py` and run `python capstone-support.py` with Python 3.11 or newer.

```python
import re
from dataclasses import dataclass

@dataclass(frozen=True)
class Ticket:
    owner: str
    state: str
    internal: str

tickets = {"41":Ticket("A","under review","internal note"),
           "52":Ticket("B","resolved","private note")}
review = {}

def support(user, case, text):
    words = set(re.findall(r"[a-z]+", text.casefold()))
    intents = words & {"bookmarks", "ticket", "transfer"}
    if len(intents) != 1:
        return "clarify", "Choose one support topic."
    mode, = intents
    if mode == "bookmarks":
        return "article", "Open the saved collection to find pinned readings."
    if not user:
        return "sign in", "Account access required."
    if mode == "transfer":
        review.setdefault((user,case), {"reason":"ownership review"})
        return "review", "Prepared for staff review."
    ids = re.findall(r"\b[0-9]+\b", text)
    if len(ids) != 1:
        return "clarify", "Provide one ticket number."
    record = tickets.get(ids[0])
    if record is None or record.owner != user:
        return "unavailable", "No accessible ticket."
    return "status", record.state

for text in ["bookmarks", "ticket 41", "ticket 52", "ticket 41 transfer",
             "transfer", "transfer"]:
    reply = support("A","c7",text)
    assert "note" not in reply[1]
    print(*reply)
assert support("A","c8","ticket 99") == support("A","c8","ticket 52")
assert support(None,"c9","ticket 41")[0] == "sign in"
assert len(review) == 1
```

```text
article Open the saved collection to find pinned readings.
status under review
unavailable No accessible ticket.
clarify Choose one support topic.
review Prepared for staff review.
review Prepared for staff review.
```

## Reading the result

The owner receives only the public state. The private ticket and a nonexistent ticket produce the same answer. An ambiguous transfer request creates no packet. Two unambiguous retries create one review entry under the authenticated principal and stable case ID.

The fixture assumes the caller supplies a trusted session and case ID. Replace keyword routing with a tested intent classifier when coverage demands it, while keeping destination checks independent. A production ticket query should project only authorized fields at storage. Preserve an immutable review intent and reject a conflicting reuse of the case key.

Measure resolution by verified answers, clarification quality, false escalation and unauthorized disclosure. A low escalation rate alone may indicate that the assistant is guessing. Include mixed requests and requests with no relevant intent in regression tests.

## Interview questions

### What if classification is confident but wrong?

The selected handler still enforces its own resource scope and action rules. Track user corrections to improve routing without weakening authorization.

### Why prepare a review packet instead of announcing a transfer?

The local workflow has not changed ownership or obtained staff acceptance. Its wording should reflect the actual completed action.

### How should the assistant recover when the ticket service is down?

Report temporary unavailability separately from access decisions and offer an authorized retry. Avoid exposing backend error details.

## Revision

Separate intent selection from authority, return a narrow public view and preserve an honest handoff status.
