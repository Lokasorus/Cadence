{"id": "ai-limits", "p": "ai", "g": "Generative AI", "title": "Rate limits", "level": "Intermediate", "tags": ["Admit requests against separate request and token budgets", "Production"], "prerequisites": "HTTP status codes, queues and generation budgets", "related": ["ai-api", "ai-fallback", "llm-window"], "sources": {"OpenAI API · Rate limits": "https://platform.openai.com/docs/guides/rate-limits", "IETF · RFC6585": "https://www.rfc-editor.org/rfc/rfc6585.html", "AWS Builders’ Library · Timeouts, retries and backoff with jitter": "https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/"}, "date": "2027-01-01", "module": "Production"}

## Admit requests against separate request and token budgets

A classroom assistant receives fifty short definitions and one request to summarize a long document. Charging each arrival as one identical unit hides the difference in computational demand. A service may face limits on requests, tokens, simultaneous generations and provider capacity. A burst that fits one budget can exhaust another.

## Reserve before starting

For an application-controlled limiter, estimate input tokens including chat formatting, then reserve an output allowance. Check both request and token availability before deducting either. If one check fails, decline admission without consuming the other budget. A reservation that exceeds total capacity cannot succeed by waiting. Reduce the request or choose another permitted path.

A token bucket has capacity C and refill rate r units per second. On every check, compute elapsed time with a monotonic clock, refill proportionally and cap the balance at C. For a request of size s against a current balance b, the idealized delay is the shortfall divided by the refill rate. With several independent constraints, use the maximum delay.

```math
b'=\min(C,b+r\Delta t),\qquad w=\max(0,(s-b')/r)
```

Provider limits can follow different accounting or time windows. A local bucket shapes load and implements application policy. It does not predict exactly when a remote provider will admit a request.

```dot
"Request plus token estimate" -> "Refill both buckets"
"Refill both buckets" -> "Check both limits"
"Check both limits" -> "Reserve atomically"
"Check both limits" -> "Return wait or reject"
"Reserve atomically" -> "Start generation"
```

## Worked example

Start with capacity two requests and 100 tokens. Refill one request and ten tokens per second. The first call reserves 80 tokens. The next needs 30, so it must wait one second even though a request slot is available. Demonstrate a later request that can never fit and check that rejection leaves the balances unchanged.

## Implementation

Save as `ai-limits.py` and run `python ai-limits.py` with Python 3.11 or newer.

```python
from math import ceil

class Gate:
    def __init__(self):
        self.requests, self.tokens, self.last = 2, 100, 0

    def admit(self, now, needed):
        if now < self.last or needed <= 0:
            raise ValueError("invalid input")
        if needed > 100:
            return "too large"
        elapsed = now - self.last
        self.requests = min(2, self.requests + elapsed)
        self.tokens = min(100, self.tokens + 10*elapsed)
        self.last = now
        delay = max(0, 1-self.requests, (needed-self.tokens)/10)
        if delay:
            return f"wait {ceil(delay)}"
        self.requests -= 1
        self.tokens -= needed
        return "start"

gate = Gate()
for now, size in [(0,80), (0,30), (1,30), (1,101), (4,10)]:
    print(gate.admit(now, size), gate.requests, gate.tokens)
assert (gate.requests, gate.tokens) == (1, 20)
assert gate.admit(4, 10) == "start"
assert gate.admit(4, 1) == "wait 1"
assert gate.tokens == 10
```

```text
start 1 20
wait 1 1 20
start 1 0
too large 1 0
start 1 20
```

## Reading the result

The first rejected request retains its available request credit. At one second the token balance reaches 30 and the waiting job can start. At the end, ten tokens remain but the request bucket is empty, demonstrating the opposite constraint. The code uses a single-threaded simulated clock. Concurrent callers require one atomic state transition across both balances.

## Integrate with real backpressure

A client receiving HTTP 429 should respect applicable server guidance such as Retry-After. Distribute retries with bounded jitter, cap attempts and stop when the response could no longer meet the original deadline. Do not assume unsuccessful calls consume no provider quota.

If actual completion usage is lower than the local reservation, reconcile it only under a clearly defined local accounting policy and guard against duplicate refunds. A concurrency semaphore addresses a different question, namely how many jobs are running right now. Release it on completion, failure and cancellation.

## Interview questions

### Why reserve output tokens that may never be generated?

The system needs an upper bound on future work before admitting a request. Conservative reservations reduce overcommitment but can lower utilization.

### Can one bucket per worker enforce a global rate?

Independent buckets multiply the aggregate allowance. Use shared atomic accounting or allocate bounded shares to workers with a controlled redistribution policy.

### What is the difference between retryable and oversized?

A temporary shortfall can clear as credits arrive. A request larger than capacity will never fit under that configuration. Return an actionable size error.

## Revision

Check every relevant budget before deducting, distinguish temporary pressure from permanent oversize and respect the original deadline across retries.
