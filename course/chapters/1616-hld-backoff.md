{"id": "hld-backoff", "p": "system", "g": "Distributed systems", "title": "Exponential backoff", "level": "Intermediate", "tags": ["Fit retries into a real deadline", "Distributed systems"], "prerequisites": "Idempotent requests, latency budgets and retryable errors", "related": ["idempotency", "hld-breaker"], "sources": {"AWS Builders’ Library · Timeouts, retries and backoff with jitter": "https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/", "Google SRE · Addressing cascading failures": "https://sre.google/sre-book/addressing-cascading-failures/"}, "date": "2027-01-01"}

## Fit retries into a real deadline

A course registration endpoint receives a burst of requests when enrollment opens. Some responses time out. Every phone waits exactly 100 milliseconds and repeats. Even after the initial burst has passed, the synchronized retries recreate it. When the server needs spare capacity to recover, retries consume that capacity.

Exponential backoff increases the maximum delay after consecutive failures. For zero-based retry index i, use the smaller of the cap and base multiplied by two to the power i. Full jitter chooses a delay uniformly from zero through that window. This spreads attempts across time. It still permits short waits, so the client also needs a maximum number of attempts, an overall deadline and a limit on aggregate retry traffic.

```dot
"Initial burst" -> "All time out"
"All time out" -> "Wait exactly 100 ms"
"Wait exactly 100 ms" -> "Second burst"
```

## Choose one owner of the retry budget

`POST /enrollments` uses a stable operation ID bound to the authenticated student and request body. A timeout is ambiguous. The server can persist `operation(id,bodyReference,outcome)` and return the original result on a retry. Use `GET /operations/{id}` when reconciliation is preferable to repeating the mutation. A validation error should return immediately. A documented overload response may include a minimum delay to honor before trying again.

Propagate a remaining deadline through the call chain. At each retry reserve time for an actual attempt and any necessary cleanup. When waiting would consume that budget, stop and expose an appropriate pending or failed outcome. Put retry policy at the layer that understands the operation and avoid independent unbounded retry loops in lower layers.

```dot
"Transient failure" -> "Check operation safety"
"Check operation safety" -> "Choose jitter"
"Choose jitter" -> "Fits deadline"
"Fits deadline" -> "Retry same ID" [label="yes"]
"Fits deadline" -> "Stop and reconcile" [label="no"]
```

## Worked example

Assume 2,000 original requests/s and three layers allowing three total attempts each. In the worst case each original generates 27 calls at the leaf, or 54,000 calls/s if sustained. With 600-byte requests that is 32.4 MB/s. One layer allowing three attempts limits the equivalent traffic to 3.6 MB/s. At 200 bytes per operation receipt, keeping an hour of distinct IDs at peak requires 1.44 GB before indexes.

With a base of 100 ms and a cap of 250 ms, the first three windows are 100, 200 and 250 ms. Their expected total wait under independent full jitter is 275 ms. The program injects fixed uniform fractions to reproduce a particular schedule without sleeping.

## Implementation

Save as `hld-backoff.py` and run `python hld-backoff.py` with Python 3.11 or newer.

```python
def run(responses, fractions, deadline, attempt_ms=80):
    draws = iter(fractions)
    elapsed = 0
    starts = []
    for index, (status, minimum) in enumerate(responses):
        if index >= 4 or elapsed + attempt_ms > deadline:
            break
        starts.append(elapsed)
        elapsed += attempt_ms
        if status == 200:
            return "done", starts
        if status not in (429, 503, 504):
            return "permanent", starts
        if index == 3:
            break
        window = min(250, 100 * 2 ** index)
        delay = max(minimum, int(next(draws) * window))
        if elapsed + delay + attempt_ms > deadline:
            break
        elapsed += delay
    return "reconcile", starts

script = [(503, 0), (429, 180), (200, 0)]
for deadline in (500, 400):
    print(run(script, [0.5, 0.25], deadline))
assert run(script, [0.5, 0.25], 500) == ("done", [0, 130, 390])
assert run([(400, 0)], [], 500) == ("permanent", [0])
assert run([(503, 0)] * 8, [0] * 3, 999)[1] == [0, 80, 160, 240]
```

```text
('done', [0, 130, 390])
('reconcile', [0, 130])
```

## Reading the result

Attempt one ends at 80 and draws a 50 ms delay. Attempt two ends at 210. Its 50 ms draw is shorter than the server's 180 ms minimum, so the next possible start is 390. Finishing at 470 fits 500 but misses 400. The shorter budget therefore stops after two attempts. Scheduling work is linear in the attempt limit and needs constant state aside from the trace.

Production should measure actual elapsed time, interrupt cancelled waits and cap retry volume across callers. A common minimum delay can synchronize clients again. Add further jitter above that floor if the deadline permits. Monitor original traffic, retries, eventual success and exhausted budgets separately. For a persistent failure, a circuit breaker or queued recovery may be cheaper.

## Interview questions

### Does exponential backoff make every operation safe to repeat?

Timing cannot prevent duplicate side effects. Require an idempotent operation, durable request identity or explicit reconciliation before retrying uncertain writes.

### Why distinguish attempts from retries?

Three retries permit four attempts including the original. A small ambiguity multiplies downstream traffic when several layers repeat it.

### When should an otherwise retryable failure return immediately?

Stop when the remaining deadline is insufficient, the caller cancelled, a shared retry budget is empty or the service requested a longer pause than the operation permits.

## Revision

Bound attempts, spread retries, honor server guidance and preserve the same operation identity. Include waiting and useful work in one deadline.
