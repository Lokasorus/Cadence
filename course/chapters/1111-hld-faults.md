{"id": "hld-faults", "p": "system", "g": "Fundamentals", "title": "Fault tolerance", "level": "Advanced", "tags": ["Contain a slow dependency before it consumes every worker", "Fundamentals"], "prerequisites": "Timeouts, replicas and idempotent requests", "related": ["hld-distributed", "hld-availability"], "sources": {"Timeouts, retries, and backoff with jitter | AWS Builder Center": "https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/", "Google SRE · Addressing cascading failures": "https://sre.google/sre-book/addressing-cascading-failures/", "Reliability - AWS Well-Architected Framework": "https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/welcome.html"}, "date": "2026-12-31"}

## Contain a slow dependency before it consumes every worker

An exam portal loads the student's submitted answers and an optional class ranking. The ranking backend becomes slow. A page handler waits for both calls, so every request holds a worker until ranking times out. Soon the queue fills and even students who only want their answers cannot get through. One fault has crossed a feature boundary.

Define the fault to tolerate. A student must still be able to inspect a committed answer when ranking is slow or unavailable. Never substitute another student's cached answer. If the authoritative submission store is unavailable, report a retryable error or an explicitly pending state. Losing the optional feature is acceptable. Inventing an answer is not.

## Spend a bounded time budget

`PUT /submissions/{id}` writes `submission(owner,id,version,answers)` conditionally. After commit, emit a scoring event. `GET /submissions/{id}` checks ownership, reads the confirmed submission and optionally joins `ranking(exam,student,as_of,position)`. Each projection has its own freshness policy. A missing ranking should be labelled unavailable so clients do not interpret it as last place.

```dot
"Shared workers" -> "Submission read"
"Submission read" -> "Wait for ranking"
"Wait for ranking" -> "Blocked workers"
```

Reserve separate capacity for ranking. Set a per-call deadline inside the total request deadline. A circuit breaker counts recent qualifying failures and stops admitting calls until a cooldown passes. A limited probe then tests recovery. A timeout caps waiting on one call, a bulkhead limits the number of simultaneous calls and a breaker suppresses repeated failures over time. Each addresses a different dimension.

```dot
"Student request" -> "Required answer"
"Required answer" -> "Ranking gate"
"Ranking gate" -> "Isolated pool" [label="healthy"]
"Ranking gate" -> "Answer alone" [label="open"]
"Isolated pool" -> "Bounded wait"
"Bounded wait" -> "Answer alone" [label="timeout"]
```

## Worked example

Suppose the portal receives 400 reads/s at peak. A two-second wait would occupy roughly 800 concurrent slots under sustained arrivals. A 50 ms ranking timeout reduces average waiting demand to about 20 slots if every call waits the full limit. Cap ranking concurrency at 16 and skip it on saturation. With 10 KB answers the peak payload is 4 MB/s. A million stored answers occupy roughly 10 GB before replicas.

The deterministic breaker below opens after two consecutive slow calls. It allows one probe after a 100 ms cooldown and closes on success. Inputs are arrival times and simulated dependency durations in milliseconds. Calls are serial so the fixture can isolate state transitions.

## Implementation

Save as `hld-faults.py` and run `python hld-faults.py` with Python 3.11 or newer.

```python
class Breaker:
    def __init__(self):
        self.failures = 0
        self.retry_at = 0
        self.calls = 0

    def ranking(self, now, duration):
        if now < self.retry_at:
            return "skipped", 0
        self.calls += 1
        if duration > 50:
            self.failures += 1
            if self.failures >= 2:
                self.retry_at = now + 50 + 100
            return "unavailable", 50
        self.failures = 0
        self.retry_at = 0
        return "ready", duration

gate = Breaker()
for start, duration in [(0,2000),(60,900),(120,5),(209,8),(210,8),(230,9)]:
    result, cost = gate.ranking(start, duration)
    print(start, "answer", result, cost)
    assert cost <= 50
assert gate.calls == 4 and gate.failures == 0
```

```text
0 answer unavailable 50
60 answer unavailable 50
120 answer skipped 0
209 answer skipped 0
210 answer ready 8
230 answer ready 9
```

## Reading the result

The second timeout completes at 110, so the next probe becomes eligible at 210. Requests at 120 and 209 spend no ranking budget. The successful probe at 210 resets the failure count. Time and storage are O(1) per breaker decision. This fixture only models the gate. Real calls need transport cancellation, a bounded pool, synchronized probe admission and an overall request deadline.

Track how often the portal serves partial pages, how long the gate stays open and whether answer latency remains healthy. A fast fallback can mask a prolonged ranking outage. Avoid synchronized probes across replicas with staggered recovery. Cap retry attempts at one layer and apply them only where repeated operations are safe.

## Interview questions

### Why can retries worsen a slowdown?

A timed-out operation may still consume backend capacity. Retrying immediately adds another request to a saturated dependency. Several retrying layers can multiply attempts for one user action.

### Why reserve separate workers if there is a timeout?

Enough simultaneous slow calls can fill the shared pool before any timeout fires. Isolation keeps capacity available for the required path even during that interval.

### How would you verify recovery?

In a controlled test, delay ranking, verify the partial response and bound in-flight work. Restore ranking and observe a limited probe followed by normal traffic. Measure whether old calls continue running after client deadlines.

## Revision

Choose a degraded response that preserves the essential invariant. Bound time, concurrent work and repeated attempts independently.
