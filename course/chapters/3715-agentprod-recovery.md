{"id": "agentprod-recovery", "p": "ai", "g": "Agentic AI", "title": "Failure recovery", "level": "Advanced", "tags": ["Recover from an acknowledgment lost after a write", "Production"], "prerequisites": "Retries, status queries and ambiguous outcomes", "related": ["tool-retries", "tool-timeouts", "agentprod-cost"], "sources": {"AWS · Making retries safe with idempotent APIs": "https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/", "AWS · Timeouts, retries, and backoff with jitter": "https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/", "LangGraph · Thinking in the Graph API": "https://docs.langchain.com/oss/python/langgraph/thinking-in-langgraph"}, "date": "2027-01-01", "module": "Production"}

## Recover from an acknowledgment lost after a write

An agent submits a request to create a draft. The service writes the draft, but the response vanishes. The caller sees a timeout. Treating that timeout as proof of failure and issuing a new operation can create a duplicate. Treating it as success can falsely reassure the user if the original request never arrived.

Classify failures by what is known about the effect. A validation rejection occurred before execution. A confirmed response establishes an outcome. A transport interruption can leave an unknown state. Unknown is a first-class state with its own recovery procedure and deadline.

## Reconcile before repeating

Persist an operation ID and intended payload before dispatch. If the service supports a reliable lookup by that ID, recover the existing receipt. If the service authoritatively reports absence and honors duplicate suppression, retry the same intent under the same ID. If the lookup itself fails, hold the operation for later reconciliation.

A negative answer from an eventually consistent replica might be stale. Rely on an authoritative read or a service guarantee that resubmission of the same key cannot create a second effect. Without either, the safest response can be to stop and seek review.

```dot
"send draft" -> "timeout"
"timeout" -> "lookup operation"
"lookup operation" -> "recover receipt" [label="present"]
"lookup operation" -> "retry same key" [label="absent"]
"lookup operation" -> "pending" [label="unavailable"]
```

## Worked example

A synthetic service can drop a request before execution or lose the reply afterward. Its authoritative receipt dictionary outlives an individual caller. A third scenario makes the status endpoint unavailable. We count actual submissions separately from distinct drafts.

## Implementation

Save as `agentprod-recovery.py` and run `python agentprod-recovery.py` with Python 3.11 or newer.

```python
class Drafts:
    def __init__(self):
        self.rows = {}
        self.calls = 0

    def submit(self, key, title, fault=None):
        self.calls += 1
        if fault == "before":
            raise TimeoutError()
        if key in self.rows and self.rows[key][0] != title:
            raise ValueError("intent changed")
        row = self.rows.setdefault(key, (title, len(self.rows)+1))
        if fault == "after":
            raise TimeoutError()
        return row[1]

    def status(self, key, online):
        if not online:
            raise ConnectionError()
        return self.rows.get(key)

def deliver(service, key, title, fault, online):
    try:
        return "confirmed", service.submit(key, title, fault)
    except TimeoutError:
        try:
            row = service.status(key, online)
        except ConnectionError:
            return "pending", None
        if row:
            if row[0] != title:
                raise ValueError("conflicting record")
            return "recovered", row[1]
        return "retried", service.submit(key, title)

for fault, online, label, calls in [
    ("before",True,"retried",2), ("after",True,"recovered",1),
    ("after",False,"pending",1), (None,True,"confirmed",1)
]:
    service = Drafts()
    result = deliver(service, "op7", "Study notes", fault, online)
    assert result[0] == label and service.calls == calls
    assert len(service.rows) == 1
    print(result, service.calls)
```

```text
('retried', 1) 2
('recovered', 1) 1
('pending', None) 1
('confirmed', 1) 1
```

## Reading the result

Both timeout paths produce exactly one draft. A lost response requires one submission and one read. A lost request requires a second submission. When status is unavailable the fixture can inspect the stored draft but the caller cannot. Its pending status accurately communicates that difference in knowledge.

The recovery retry succeeds by construction. A real second timeout should re-enter the bounded reconciliation path. Retain records long enough for delayed replies and provide an operator queue for unresolved outcomes. Never use a fresh operation key to escape a stuck request without deciding what to do about the original effect.

## Interview questions

### How does reconciliation differ from compensation?

Reconciliation discovers what happened. Compensation performs a separate business action to offset an already confirmed effect, which may itself fail.

### Can a connection failure always be classified as pre-execution?

Only when the transport can establish that the request could not have reached the service. Many interruptions occur after delivery.

### What should the assistant say while pending?

Explain that the operation has no confirmed outcome and identify how its status will be resolved. Avoid promising success or prompting an immediate duplicate request.

## Revision

Persist the intended operation, distinguish uncertainty from rejection and recover authoritative receipts before repeating effects.
