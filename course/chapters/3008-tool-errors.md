{"id": "tool-errors", "p": "ai", "g": "Agentic AI", "title": "Errors", "level": "Intermediate", "tags": ["Classify errors by what the caller can do next", "Tools"], "prerequisites": "Exceptions, result records and service boundaries", "related": ["tool-execution", "agent-observation", "ai-fallback"], "sources": {"LangGraph · Thinking in the Graph API": "https://docs.langchain.com/oss/python/langgraph/thinking-in-langgraph", "Model Context Protocol · Tools": "https://modelcontextprotocol.io/specification/2025-11-25/server/tools", "Temporal · Activity definition": "https://docs.temporal.io/activity-definition"}, "date": "2027-01-01", "module": "Tools"}

## Classify errors by what the caller can do next

A learner asks for notes from a lesson that has no annotations. Another learner asks while the notebook service is offline. Returning an empty string in both cases makes the outage look like an empty notebook. An assistant might then recommend rebuilding notes that still exist.

An error contract should communicate the state of the operation and the next sensible action. A completed search may legitimately have no matches. An invalid identifier needs a correction. A temporary availability problem may justify a bounded retry. A denied operation should stop. An uncertain write needs reconciliation before another attempt.

## Translate at the service boundary

Provider-specific exceptions belong in the tool adapter. Translate known exceptions into a small set of stable application outcomes. Map those outcomes to actions in the controller. This split lets one provider use a status code and another raise a timeout while preserving the same high-level recovery policy.

Avoid catching every exception and labeling it temporary. A missing dictionary key inside the adapter may indicate a programming error. Automatic retries would repeat the same bug and increase load. Preserve an internal diagnostic with an operation identifier and show the caller a safe error category. Unexpected failures should reach the owning error handler.

```dot
"Tool response" -> "Classify outcome"
"Classify outcome" -> "Show empty result"
"Classify outcome" -> "Request error"
"Request error" -> "Clarify or stop"
"Classify outcome" -> "Timeout"
"Timeout" -> "Retry read"
"Timeout" -> "Check receipt"
```

## Worked example

An in-memory notebook exposes read and save operations. It can signal missing access or lose a response. For the same timeout, a read can be retried within budget, while a save should check whether its effect was committed. Test how the adapter handles an unexpected implementation failure.

## Implementation

Save as `tool-errors.py` and run `python tool-errors.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Result:
    kind: str
    value: tuple = ()

def service(operation, key):
    if key == "restricted":
        raise PermissionError("internal detail")
    if key == "offline":
        raise TimeoutError()
    if key == "broken":
        raise RuntimeError("adapter defect")
    if operation == "save":
        return ("receipt",)
    return () if key == "empty" else ("queue summary",)

def invoke(operation, key):
    if operation not in {"read", "save"} or not key.strip():
        return Result("invalid")
    try:
        return Result("ok", service(operation, key))
    except PermissionError:
        return Result("denied")
    except TimeoutError:
        return Result("unknown" if operation == "save" else "temporary")

def next_step(result, retries):
    if result.kind == "ok":
        return "show result" if result.value else "show empty"
    if result.kind == "temporary" and retries > 0:
        return "retry"
    return {"invalid": "clarify", "unknown": "check receipt"}.get(result.kind, "stop")

for op, key in [("read", "empty"), ("read", "restricted"), ("read", ""),
                ("read", "offline"), ("save", "offline")]:
    result = invoke(op, key)
    print(result.kind, next_step(result, 1))
assert next_step(invoke("read", "offline"), 0) == "stop"
try:
    invoke("read", "broken")
except RuntimeError:
    print("reported to host")
```

```text
ok show empty
denied stop
invalid clarify
temporary retry
unknown check receipt
reported to host
```

## Reading the result

The empty tuple is a successful response with no notes. The permission error becomes a stop decision without returning the service's internal message. The invalid key is detected before dispatch. The two timeouts produce different recovery actions because only one operation can create a new record. The final exception reaches the host as intended.

The fixture does not implement a receipt store. A production write should have a stable operation ID and a status lookup or documented replay guarantee. If neither exists, explain that completion is uncertain and avoid automatically repeating a nonreversible action.

## Make failures measurable

Track outcomes separately by operation and provider version. An increase in invalid inputs may indicate a changed schema. A rise in successful empty searches may point to a broken index even if technical error rates remain low. Keep error categories bounded. Raw exception strings can contain personal data and create an unmanageable number of distinct metric labels.

## Interview questions

### Why distinguish an error from a negative business result?

“No available seat” is a legitimate answer to a completed check. An unavailable service supplies no evidence about seats. The correct user messages differ.

### Can a model repair an invalid request?

It may correct a formatting problem from available context. If a required value is missing, ask the learner or retrieve authorized evidence instead of guessing.

### What should happen to unexpected exceptions?

Record controlled diagnostics, stop the affected step and surface a failure to the host. Add a new recovery category only after understanding the failure mode.

## Revision

Classify outcomes by their recovery semantics. Preserve valid empty results, separate transient reads from uncertain writes and keep implementation faults visible.
