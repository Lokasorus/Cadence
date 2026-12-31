{"id": "hld-breaker", "p": "system", "g": "Distributed systems", "title": "Circuit breaker", "level": "Intermediate", "tags": ["Stop repeated calls to a failing dependency", "Distributed systems"], "prerequisites": "Timeouts, failure detection and fallback behavior", "related": ["hld-detector", "hld-latency"], "sources": {"Azure Architecture Center · Circuit breaker": "https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker", "Google SRE · Addressing cascading failures": "https://sre.google/sre-book/addressing-cascading-failures/", "AWS Builders’ Library · Timeouts, retries and backoff with jitter": "https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/"}, "date": "2027-01-01"}

## Stop repeated calls to a failing dependency

A course page fetches a title, enrollment state and optional recommendations. A recommendation outage changes one request from 30 milliseconds to two seconds. Waiting for that optional response on every page can exhaust the same connection pool used for essential enrollment data. A circuit breaker remembers recent failures and temporarily prevents new calls through that path.

Closed means ordinary requests flow. Open means callers immediately receive a fallback or an explicit failure. Half-open admits a limited number of test calls after a cooling period. Successful tests allow recovery. Failed tests reopen the circuit. Each individual call still needs a timeout. A breaker cannot rescue a thread that will wait forever for an existing response.

```dot
"Course page" -> "Recommendations"
"Recommendations" -> "Slow timeout"
"Slow timeout" -> "Pool full"
"Pool full" -> "Enrollment delayed"
```

## Define the failure domain before counting errors

Scope a circuit to a dependency, operation and region where failures share a cause. Keep `breaker(state,consecutiveFailures,retryAt,probe)` locally for a simple client. `GET /courses/C` checks admission before spending connection capacity. Return a page without recommendations when blocked. For a mandatory write, return an explicit unavailable response and preserve operation identity for a safe retry.

Count transport failures, timeouts and the server failures the client can reasonably attribute to the dependency. Input validation errors usually indicate a caller problem and should not disable access for everyone. A rolling failure ratio with a minimum sample count suits high volume. Consecutive failures keep a low-volume example understandable. Use monotonic elapsed time and guarantee a probe slot cannot be held indefinitely.

```dot
"Closed" -> "Open" [label="threshold"]
"Open" -> "Fallback" [label="cooling"]
"Open" -> "Half open" [label="one probe"]
"Half open" -> "Closed" [label="healthy"]
"Half open" -> "Open" [label="failed"]
```

## Worked example

At 400 pages/s and a two-second dependency timeout, the offered concurrency approaches 800 outstanding calls. A 100-connection pool saturates first. At 16 KB of retained state per request, 800 waiting calls tie up 12.8 MB before sockets and stacks. Skipping a 5 KB recommendation response saves up to 2 MB/s of successful payload at peak, though protecting the pool is the immediate purpose.

The trace uses explicit timestamps and synchronous admission. A caller identifies its circuit generation so a late success from an old call cannot close a newer open circuit. One half-open probe is permitted at a time.

## Implementation

Save as `hld-breaker.py` and run `python hld-breaker.py` with Python 3.11 or newer.

```python
class Breaker:
    def __init__(self):
        self.state = "closed"
        self.failures = self.generation = self.retry_at = 0

    def admit(self, now):
        if self.state == "open" and now >= self.retry_at:
            self.state = "probe"
            return self.generation
        if self.state == "closed":
            return self.generation
        return None

    def finish(self, ticket, ok, now):
        if ticket is None or ticket != self.generation:
            return
        if ok:
            self.state, self.failures = "closed", 0
        else:
            self.failures += 1
            if self.state == "probe" or self.failures >= 2:
                self.generation += 1
                self.state, self.retry_at = "open", now + 5

b = Breaker()
late = b.admit(0)
for now in (1, 2):
    b.finish(b.admit(now), False, now)
b.finish(late, True, 3)
print(b.state, b.admit(6))
probe = b.admit(7)
assert probe is not None and b.admit(7) is None
b.finish(probe, False, 8)
print(b.state, b.retry_at)
b.finish(b.admit(13), True, 14)
assert b.state == "closed" and b.failures == 0
print(b.state)
```

```text
open None
open 13
closed
```

## Reading the result

The second failure opens the circuit until time 7. The stale success belongs to generation zero. The first probe fails at 8 and extends the block to 13. A successful second probe restores ordinary traffic. Each transition takes constant work and storage per circuit. Synchronize transitions across threads and complete each admitted ticket once, including timeout and cancellation paths.

Track blocked requests separately from dependency failures, along with probe success and time spent open. Randomize cooldown across clients. Fallbacks must respect user permissions and freshness constraints. Separate resource pools help when failure sharing extends beyond a single dependency. A small retry budget may handle isolated transient errors without opening a circuit.

## Interview questions

### Why can an open circuit make the dependency's error graph look better?

Most calls never reach it. Measure the user-visible fallback rate and number of attempted calls alongside server errors.

### What makes a useful recovery probe?

It exercises the failing path with a bounded deadline and minimal side effects. An unrelated health endpoint can succeed while the actual operation remains broken.

### How would you prevent every client probing simultaneously?

Add bounded randomness to cooldown, limit probes per process and restore load gradually. A large synchronized fleet can otherwise recreate the outage.

## Revision

Count failures at the right scope. Reject cheaply while open, admit bounded recovery probes and guard against late responses from older attempts.
