{"id": "tool-approval", "p": "ai", "g": "Agentic AI", "title": "Human approval", "level": "Intermediate", "tags": ["Bind approval to a specific proposed change", "Tools"], "prerequisites": "Access decisions, state transitions and stable identifiers", "related": ["tool-permissions", "checkpoint", "agent-action"], "sources": {"LangChain · Human review": "https://docs.langchain.com/oss/python/langchain/human-in-the-loop", "LangGraph · Interrupts": "https://docs.langchain.com/oss/python/langgraph/interrupts", "LangGraph · Persistence and durable execution": "https://docs.langchain.com/oss/python/langgraph/durable-execution"}, "date": "2027-01-01", "module": "Tools"}

## Bind approval to a specific proposed change

A learner asks an assistant to organize tomorrow's study plan. The assistant proposes replacing a twenty-minute revision block with a longer practice session. Before saving, the learner should see which block will change, its current value and the exact proposed replacement. A generic “continue” prompt gives too little information to make that decision.

An approval gate pauses execution until an authorized person decides what should happen. The pending record needs a stable identity, a snapshot of the proposal, the intended reviewer, the target revision and an expiry. The controller can release its worker while the review remains pending. When a decision arrives, reload the record and check that it still describes the intended effect.

## Handle change during the pause

Suppose the learner edits the plan on another device while the assistant waits. The original review describes an earlier version. Applying the change over the newer plan could silently overwrite work. Compare the current resource revision with the approved base revision and require a fresh proposal on a mismatch.

A reviewer may also edit a suggestion. Treat a material edit as a new payload and validate it under the same rules. The execution step should use the stored accepted payload. It should never ask a model to recreate what the person approved from a conversational summary.

```dot
"Proposed edit" -> "Store exact preview"
"Store exact preview" -> "Wait for decision"
"Wait for decision" -> "Reject or expire"
"Wait for decision" -> "Recheck access and version"
"Recheck access and version" -> "Save once"
"Recheck access and version" -> "Request new review"
```

## Worked example

Store three proposals in a local review table. Two target the same version of the plan. Approve the first twice and then approve the outdated second request. Check that an unrelated reviewer cannot consume a pending decision and that an expired approval never changes the plan.

## Implementation

Save as `tool-approval.py` and run `python tool-approval.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Proposal:
    reviewer: str
    revision: int
    before: str
    after: str
    expires: int

plan = {"owner": "A", "revision": 4, "text": "20 min review"}
pending, outcomes = {}, {}

def propose(key, replacement, expires):
    if key in pending or key in outcomes or not replacement.strip():
        raise ValueError("invalid proposal")
    pending[key] = Proposal(plan["owner"], plan["revision"], plan["text"],
                            replacement, expires)
    return pending[key]

def decide(key, actor, approve, now):
    item = pending[key]
    if actor != item.reviewer or actor != plan["owner"]:
        return "not allowed"
    if key in outcomes:
        return outcomes[key]
    if now >= item.expires:
        status = "expired"
    elif approve is not True:
        status = "declined"
    elif (item.revision, item.before) != (plan["revision"], plan["text"]):
        status = "stale"
    else:
        plan.update(revision=item.revision + 1, text=item.after)
        status = "saved"
    outcomes[key] = status
    return status

print(propose("p1", "30 min practice", 50))
propose("p2", "40 min reading", 60)
print(decide("p1", "B", True, 10))
print(decide("p1", "A", True, 12))
print(decide("p1", "A", True, 13))
print(decide("p2", "A", True, 14))
propose("p3", "10 min recap", 30)
print(decide("p3", "A", True, 30))
assert plan["revision"] == 5 and plan["text"] == "30 min practice"
```

```text
Proposal(reviewer='A', revision=4, before='20 min review', after='30 min practice', expires=50)
not allowed
saved
saved
stale
expired
```

## Reading the result

The unrelated reviewer receives a refusal and the request remains available to its owner. The first valid approval advances revision four to five. The duplicate returns the existing outcome without applying another change. The second proposal still names revision four and therefore becomes stale. The third expires exactly at its deadline.

In this exercise the proposal records remain in a dictionary after resolution so a repeated request can check reviewer identity and read the existing status. A production store should track pending and terminal states explicitly and keep review records only as long as policy requires. Check the current actor through the host's trusted session.

## Make the transition durable

Commit the decision and the local change atomically. If execution occurs in a separate system, record an approved operation ID and reconcile its receipt before marking it complete. Keep approval, dispatch and completion visible as distinct events. The local demonstration assumes one process and sequential calls.

## Interview questions

### What makes an approval prompt meaningful?

Show the precise effect, the affected resource, the current and proposed values and any important consequences. Let the person decline without losing unrelated work.

### Why check both expiry and target revision?

A proposal can become inappropriate with time even if the resource remains unchanged. A recent proposal can also become obsolete immediately after another edit.

### Can a review gate replace a permission check?

Review communicates intent. The runtime still verifies current authority, valid arguments and the state of the target before applying a change.

## Revision

Persist the exact proposal, verify who is deciding and compare the target revision. Record one terminal outcome and make repeated delivery safe.
