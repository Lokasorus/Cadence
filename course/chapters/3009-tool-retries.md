{"id": "tool-retries", "p": "ai", "g": "Agentic AI", "title": "Retries", "level": "Intermediate", "tags": ["Retry a transient operation within one shared budget", "Tools"], "prerequisites": "Transient errors, elapsed time and probability", "related": ["tool-errors", "agent-action", "ai-fallback"], "sources": {"AWS · Timeouts, retries, and backoff with jitter": "https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/", "Stripe · Idempotent requests": "https://docs.stripe.com/api/idempotent_requests", "LangGraph · Persistence and durable execution": "https://docs.langchain.com/oss/python/langgraph/durable-execution"}, "date": "2027-01-01", "module": "Tools"}

## Retry a transient operation within one shared budget

A glossary service is briefly overloaded. Hundreds of assistants receive a temporary failure at the same moment. If every client retries after precisely one second, the second wave may recreate the overload. A retry policy should improve the chance of completing a request while limiting how much additional work the service must absorb.

Begin with eligibility. A failed read with a temporary status may be retried. A permanently invalid request needs different arguments. An operation with an uncertain external effect needs a replay guarantee or reconciliation. Decide this before calculating any delay.

## Space attempts apart

Exponential backoff increases the delay ceiling after successive failures. A cap prevents it from growing indefinitely. Full jitter chooses a delay uniformly from zero to that ceiling, spreading requests that initially failed together. If b is the base delay, C the maximum and i the zero-based retry index, the upper bound is

```math
d_i=\min(C,b\,2^i),\qquad W_i\sim U(0,d_i)
```

The expected wait at each retry is half its ceiling. That expectation is unsuitable as a hard deadline guarantee. Track actual elapsed service time and waiting time. Reserve enough time for the next operation, and stop when either the attempt limit or the remaining time is exhausted.

```dot
"Read attempt" -> "Success or permanent stop"
"Read attempt" -> "Temporary failure"
"Temporary failure" -> "Draw jitter"
"Draw jitter" -> "Check remaining time"
"Check remaining time" -> "Wait and retry"
"Check remaining time" -> "Budget stop"
```

## Worked example

Use a virtual clock in milliseconds. Each read costs 20 milliseconds. The first two retry ceilings are 100 and 200. Script the random fractions as one half and one quarter so the two waits are both 50 milliseconds. Run the same responses under different deadlines and test a permanent failure.

## Implementation

Save as `tool-retries.py` and run `python tool-retries.py` with Python 3.11 or newer.

```python
def read_with_retry(statuses, fractions, budget, max_attempts=4):
    elapsed, waits = 0, []
    stream, jitter = iter(statuses), iter(fractions)
    duration = 20
    for attempt in range(max_attempts):
        if elapsed + duration > budget:
            return "deadline", elapsed, waits
        code = next(stream)
        elapsed += duration
        if code == 200:
            return "success", elapsed, waits
        if code not in {429, 503}:
            return "permanent", elapsed, waits
        if attempt + 1 == max_attempts:
            break
        ceiling = min(400, 100 * 2**attempt)
        sample = next(jitter)
        if not 0 <= sample < 1:
            raise ValueError("invalid jitter sample")
        wait = int(ceiling * sample)
        if elapsed + wait + duration > budget:
            return "deadline", elapsed, waits
        elapsed += wait
        waits.append(wait)
    return "attempt limit", elapsed, waits

stream = [503, 429, 200]
print(read_with_retry(stream, [0.5, 0.25], 200))
print(read_with_retry(stream, [0.5, 0.25], 150))
print(read_with_retry([400], [], 200))
assert read_with_retry([503], [], 200, 1)[0] == "attempt limit"
assert read_with_retry([], [], 10)[0] == "deadline"
assert read_with_retry(stream, [0.5, 0.25], 160)[0] == "success"
```

```text
('success', 160, [50, 50])
('deadline', 90, [50])
('permanent', 20, [])
```

## Reading the result

The first run spends sixty milliseconds on three reads and one hundred waiting. The second run finishes the second attempt at millisecond ninety. One more wait and read would end at 160, beyond its 150-millisecond deadline. Returning immediately preserves the remaining sixty milliseconds for a fallback. The permanent failure consumes just one attempt.

The example assumes exact read duration, rounds waits down to integral milliseconds and treats two statuses as transient for this particular service. A real adapter should honor applicable server retry guidance, use a monotonic clock and enforce per-call deadlines. If the server asks for a delay beyond the total budget, stop or reschedule explicitly.

## Avoid multiplied retries

If an agent makes three attempts and each SDK invocation makes three more, the backend may receive nine requests. Coordinate retry ownership, count actual network attempts and set a shared deadline across layers. Measure successful recoveries and added requests together. A high recovery percentage may conceal an excessive load multiplier.

## Interview questions

### Why add jitter when backoff already increases delays?

Deterministic clients that fail together can stay synchronized at every retry. A random delay spreads their next arrival times.

### Does a maximum attempt count bound elapsed time?

A single attempt could remain blocked indefinitely. The transport also needs a deadline and cancellation behavior.

### How would you test a retry policy without sleeping?

Inject a time source, response sequence and random samples. Verify exact attempt times, stopping conditions and the absence of extra calls after success.

## Revision

Check retry eligibility, space attempts with capped jitter, charge waits and calls to one deadline and ensure only one layer owns the retry policy.
