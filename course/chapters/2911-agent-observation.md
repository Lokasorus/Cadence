{"id": "agent-observation", "p": "ai", "g": "Agentic AI", "title": "Observation", "level": "Intermediate", "tags": ["Interpret a tool result without inventing missing facts", "Foundations"], "prerequisites": "Tool calls, typed results and state updates", "related": ["agent-perception", "agent-action", "parallel-tools"], "sources": {"Yao et al. · ReAct": "https://arxiv.org/abs/2210.03629", "Gymnasium · Environment API": "https://gymnasium.farama.org/api/env/", "OpenAI Agents SDK · Results": "https://openai.github.io/openai-agents-python/results/"}, "date": "2027-01-01", "module": "Foundations"}

## Interpret a tool result without inventing missing facts

A catalog assistant checks whether a seat is available. The service can return zero seats, a positive count or an error. A careless adapter converts every response to a truth value. The integer zero and a missing value both look false, so the assistant may tell a student that a class is full during a service outage.

An observation is information returned to the decision process after an interaction. It may be partial, delayed or associated with a previous request. A result can be valid at the time it was produced and still be too old to support a current recommendation. The runtime should translate a provider response into a small record with an outcome, a value when available and enough provenance to interpret it.

## Check identity before meaning

Assign each request a call ID. A result must correspond to the active call and the expected resource. This becomes especially important when parallel operations finish in a different order from their dispatch. A valid response for a different course cannot be used to fill the current observation.

Use explicit states for a successful reading, temporary unavailability and an invalid observation. A genuine zero is a successful reading. Define a freshness window based on how quickly the environment changes. Clock comparisons in this exercise use one simulated time source, avoiding disagreement between machines.

```dot
"Provider response" -> "Match call and course"
"Match call and course" -> "Check status and age"
"Check status and age" -> "Validated count"
"Check status and age" -> "Unknown or stale"
"Validated count" -> "Full or available"
```

## Worked example

At simulated second 100 the tutor receives several candidate replies to call 17. Measurements up to five seconds old are usable. Accept a zero-seat result exactly on the boundary, then test a timeout, a late reply, a Boolean in place of an integer and an answer for the wrong call.

## Implementation

Save as `agent-observation.py` and run `python agent-observation.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass, replace

@dataclass(frozen=True)
class Reply:
    call: int
    course: str
    measured: int
    status: str
    seats: int | None

def interpret(reply, expected, course, now, ttl=5):
    if (reply.call, reply.course) != (expected, course):
        return "unrelated"
    if reply.status == "timeout":
        return "unavailable"
    if reply.status != "ok" or type(reply.measured) is not int:
        return "invalid"
    if not 0 <= now - reply.measured <= ttl:
        return "check again"
    if type(reply.seats) is not int or reply.seats < 0:
        return "invalid"
    return "full" if reply.seats == 0 else f"{reply.seats} available"

base = Reply(17, "DBMS", 95, "ok", 0)
cases = [base, replace(base, seats=2), replace(base, status="timeout", seats=None),
         replace(base, measured=94), replace(base, seats=True), replace(base, call=16)]
outcomes = [interpret(row, 17, "DBMS", 100) for row in cases]
print(*outcomes, sep="\n")
assert outcomes == ["full", "2 available", "unavailable", "check again",
                    "invalid", "unrelated"]
assert interpret(replace(base, measured=101), 17, "DBMS", 100) == "check again"
```

```text
full
2 available
unavailable
check again
invalid
unrelated
```

## Reading the result

The first response is exactly five seconds old and contains a valid zero. The timeout carries no availability information. The six-second-old result once described a full class, but the decision needs a fresh reading. Python treats Boolean values as a subtype of integer, so the exact type check prevents a malformed flag from becoming a seat count.

This adapter takes constant work per reply. A controller handling many concurrent operations can maintain a dictionary keyed by pending call IDs. Remove entries after completion or expiry, and retain enough metadata to recognize duplicate results. Avoid feeding large raw service responses into the model when a compact observation is sufficient.

## Explain the remaining uncertainty

A positive count supports a statement about the latest observation. It does not guarantee a place. Another student could enroll before the next action. An actual enrollment would require a separate permitted operation and a confirmed receipt. A useful interface can show the measurement time and distinguish a stale result from a failed refresh.

## Interview questions

### Why keep status separate from the data field?

A status says whether the adapter has evidence. The data field describes that evidence. Valid empty results and unavailable results require different decisions.

### How would you handle a late response after a retry?

Associate it with the original attempt. Accept it only if the operation's correlation and freshness rules allow it, and prevent a superseded result from replacing newer state.

### Should an invalid result be sent directly to the model for interpretation?

Preserve a bounded diagnostic for operations and send the decision component an explicit invalid state. Guessing the missing fields can turn malformed data into a misleading action.

## Revision

Match observations to the right operation, validate freshness and data types, and preserve the difference between an empty result and missing evidence.
