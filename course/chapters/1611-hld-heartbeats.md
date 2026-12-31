{"id": "hld-heartbeats", "p": "system", "g": "Distributed systems", "title": "Heartbeats", "level": "Intermediate", "tags": ["Measure recent contact without confusing it with readiness", "Distributed systems"], "prerequisites": "Network timeouts, process restarts and leases", "related": ["hld-leader", "hld-gossip"], "sources": {"Kubernetes · Leases": "https://kubernetes.io/docs/concepts/architecture/leases/", "AWS Builders’ Library · Leader election": "https://aws.amazon.com/builders-library/leader-election-in-distributed-systems/", "Akka · Phi accrual failure detector": "https://doc.akka.io/libraries/akka-core/current/typed/failure-detector.html"}, "date": "2027-01-01"}

## Measure recent contact without confusing it with readiness

An image worker renews a lease every five seconds. At noon its last renewal is eleven seconds old. It might be down, waiting for CPU or alive behind a delayed link. Starting a replacement immediately may be appropriate for disposable work, but granting both machines permission to publish the same result can corrupt the catalog.

A heartbeat is periodic evidence that a communication path and some portion of a process recently worked. Liveness asks whether the process can still make progress. Readiness asks whether it should receive new requests. A heartbeat emitted by a dedicated thread can continue even while a job executor is stuck. For a useful signal define which component emits it and what progress indicators travel with it.

```dot
"Heartbeat thread" -> "Monitor sees green"
"Executor blocked" -> "No thumbnails"
"Monitor sees green" -> "More work assigned"
```

## Track elapsed time at the observer

On registration the coordinator assigns a worker incarnation. `PUT /workers/W/heartbeat` carries that incarnation, a strictly increasing sequence and the latest completed job counter. Store `worker(id,epoch,seq,lastReceipt,progress,progressAt)`. A fresh sequence updates local receipt time. A duplicate or a delayed packet from a retired incarnation must not extend the current worker's visibility. Authenticate the sender and limit which record it can renew.

Use a monotonic observer clock for elapsed durations. Raw monotonic readings cannot be compared between machines or across observer restarts. Re-establish evidence after restart. `GET /workers/W` can report both contact age and progress age. If the queue is empty a constant progress counter is healthy. When jobs wait, old progress can justify draining the worker even with recent heartbeats.

```dot
"Worker epoch 4" -> "Check identity and sequence"
"Check identity and sequence" -> "Contact age"
"Check identity and sequence" -> "Job progress age"
"Contact age" -> "Suspect if silent"
"Job progress age" -> "Drain if busy and stuck"
```

## Worked example

Assume five-second intervals and a fifteen-second silence threshold. A failure just after a successful receipt takes about fifteen seconds to detect. One just before the next scheduled renewal takes about ten, ignoring scan time and packet jitter. At 30,000 workers the average is 6,000 requests/s or 1.2 MB/s for 200-byte records. Aligned timers can generate 30,000 requests in a second. A 128-byte current record per worker needs 3.84 MB before indexes.

The program supplies explicit receipt times from one observer. It checks the exact threshold, a replayed sequence, an obsolete worker incarnation and the difference between idle and stalled.

## Implementation

Save as `hld-heartbeats.py` and run `python hld-heartbeats.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass
class Worker:
    epoch: int
    seq: int = -1
    receipt: int | None = None
    completed: int = 0
    advanced: int = 0

    def observe(self, epoch, seq, completed, now):
        if epoch != self.epoch or seq <= self.seq or completed < self.completed:
            return False
        if self.receipt is None or completed > self.completed:
            self.advanced = now
        self.receipt, self.seq, self.completed = now, seq, completed
        return True

    def status(self, now, waiting):
        if self.receipt is None:
            return "unknown"
        if now - self.receipt >= 15:
            return "suspect"
        if waiting and now - self.advanced >= 20:
            return "drain"
        return "ready"

worker = Worker(4)
assert worker.status(0, False) == "unknown"
for t in range(0, 21, 5):
    assert worker.observe(4, t // 5, 7, t)
print(worker.status(20, False), worker.status(20, True))
assert not worker.observe(3, 99, 18, 30)
assert not worker.observe(4, 4, 7, 32)
print(worker.status(34, False), worker.status(35, False))
assert worker.observe(4, 5, 8, 36)
print(worker.status(36, True))
```

```text
ready drain
ready suspect
ready
```

## Reading the result

At time 20 the worker has recent contact and no new completions. A backlog changes the routing recommendation. Neither rejected packet refreshes time 20. Time 35 reaches the silence threshold and the valid progress at 36 restores readiness. Each update takes constant time. Scanning every worker costs linear time, so large observers may use an expiry heap or timer wheel.

Monitor the distribution of arrival gaps, scheduling pauses and fleet-wide missed renewals. Randomize initial phases. A shared network incident can cause mass false alarms, so cap replacement rates and require separate ownership evidence before destructive failover. Passive traffic can substitute for dedicated pings when a continuously active protocol already carries comparable information.

## Interview questions

### Why use local receipt time?

Sender clocks can disagree. A local elapsed-time clock avoids wall-clock adjustments, though a delayed packet can still overstate recent health.

### Can a valid heartbeat prove a worker can process the next job?

It only covers the path that generated and delivered it. Check execution progress, queue age and dependency readiness separately.

### What happens when the monitor itself pauses?

Many timeouts may fire on resumption. Detect local scheduling gaps and seek independent observations before triggering a fleet-wide replacement.

## Revision

Specify the emitter, identity, sequence, clock and timeout. Treat silence as uncertain evidence and measure progress only when work is expected.
