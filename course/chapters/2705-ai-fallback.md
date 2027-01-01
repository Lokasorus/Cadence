{"id": "ai-fallback", "p": "ai", "g": "Generative AI", "title": "Fallbacks", "level": "Intermediate", "tags": ["Recover from an unavailable model without changing the task", "Production"], "prerequisites": "Routing, request budgets and stream completion", "related": ["ai-routing", "ai-stream", "ai-api"], "sources": {"AWS Builders’ Library · Timeouts, retries and backoff with jitter": "https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/", "IETF · RFC9110": "https://www.rfc-editor.org/rfc/rfc9110.html", "IETF · RFC6585": "https://www.rfc-editor.org/rfc/rfc6585.html"}, "date": "2027-01-01", "module": "Production"}

## Recover from an unavailable model without changing the task

A study question reaches the primary model during a temporary outage. The application has a smaller local fallback. A second model can improve availability only if it supports the required input, output schema, context length and data scope. A fallback that drops citations or sends restricted content to an unapproved service violates the original request.

## Classify failures before choosing a response

A temporary capacity error may justify a bounded wait or another eligible endpoint. A request with an invalid schema needs correction. A missing permission must remain a denial. A policy refusal should be surfaced under the application's policy. Sending the same disallowed request to other models until one complies would defeat that policy.

Distinguish a retry from a fallback. A retry repeats the operation against the same service. A fallback changes the serving path and can change quality, cost or available features. A degraded answer should have an explicit status so the interface can disclose changes that matter to the reader.

## Protect a shared deadline

Reserve time for validation and delivery. Before a second call, compare the remaining budget with its expected service time. For transient overload use bounded backoff with jitter and honor applicable retry guidance. Keep retry behavior in one layer where possible. Three nested components each making three attempts can generate up to 27 downstream calls for one user request.

```dot
"Primary call" -> "Complete result"
"Primary call" -> "Classify failure"
"Classify failure" -> "Stop on refusal"
"Classify failure" -> "Check backup eligibility"
"Check backup eligibility" -> "Bounded fallback"
"Check backup eligibility" -> "Unavailable"
```

## Worked example

Simulate a read-only request with a fixed deadline in milliseconds. The primary fails after 80 milliseconds. A compatible backup needs 100 milliseconds and final validation needs 20. At exactly 200 milliseconds the fallback fits. Try one millisecond less, an incompatible output contract, a refusal and a partially delivered stream.

## Implementation

Save as `ai-fallback.py` and run `python ai-fallback.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Endpoint:
    name: str
    scopes: frozenset
    schema: str
    latency: int

backup = Endpoint("local", frozenset(["study"]), "answer-v2", 100)

def run(failure, budget, schema="answer-v2", scope="study", partial=False):
    calls = ["primary"]
    elapsed, reserve = 80, 20
    if budget < elapsed:
        return "deadline", calls
    if partial:
        return "interrupted", calls
    if failure not in {"timeout", "overloaded"}:
        return failure, calls
    if scope not in backup.scopes or backup.schema != schema:
        return "ineligible", calls
    if elapsed + backup.latency + reserve > budget:
        return "deadline", calls
    calls.append(backup.name)
    return "fallback", calls

for status, budget in [("timeout", 200), ("timeout", 199), ("refused", 500)]:
    print(run(status, budget))
print(run("overloaded", 500, schema="answer-v3"))
assert run("timeout", 500, partial=True) == ("interrupted", ["primary"])
assert run("timeout", 500, scope="private")[0] == "ineligible"
assert run("invalid", 500)[1] == ["primary"]
```

```text
('fallback', ['primary', 'local'])
('deadline', ['primary'])
('refused', ['primary'])
('ineligible', ['primary'])
```

## Reading the result

The second call occurs only for a recognized transient failure with compatible scope and schema and sufficient time. The 199-millisecond case stops before wasting a call. The example simulates a failure path and assumes exact durations. In a live service use a monotonic deadline, measure time after each operation and cancel work that cannot complete within the remaining allowance.

## Handle partial progress

Once a user has seen a partial answer, a new model may produce incompatible wording or facts. Mark the first attempt interrupted and present a fresh generation separately. For operations with side effects, a timeout can leave the outcome unknown. Reconcile the original operation using a stable identifier before repeating any change. The read-only exercise avoids external writes.

Track primary success, fallback success, deadline failures, extra cost and quality by serving path. A high combined success rate can conceal a persistent primary failure or a large decline in answer support.

## Interview questions

### Why avoid a fallback after a validation error?

The original request may be invalid independent of model choice. Repair the contract or missing fields first. A provider-specific incompatibility requires an explicit validated adapter.

### What if both models share the same overloaded dependency?

Switching endpoints may add traffic without restoring capacity. Identify shared dependencies, shed optional work and apply independent concurrency limits.

### How can successful fallback harm evaluation?

Mixing its answers into primary metrics can attribute degraded quality or higher latency to the wrong model. Log the selected path and evaluate each one separately.

## Revision

Classify the failure, preserve the request's constraints, share one deadline and handle visible or committed progress before retrying.
