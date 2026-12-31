{"id": "hld-dlq", "p": "system", "g": "Messaging", "title": "Dead letters", "level": "Intermediate", "tags": ["Recover a failed import without replaying the incident", "Messaging"], "prerequisites": "At-least-once processing and durable queues", "related": ["hld-delivery", "hld-queues"], "sources": {"AWS · SQS dead-letter queues": "https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html", "AWS · At-least-once delivery": "https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/standard-queues-at-least-once-delivery.html"}, "date": "2027-01-01"}

## Recover a failed import without replaying the incident

A grade importer reads one file reference per message. The file store occasionally times out. A newly deployed exporter also writes an unfamiliar schema. Both failures interrupt processing, but only the timeout may disappear on its own. Unconditionally returning every failure to the head of the queue can consume the entire worker pool and keep valid grades waiting.

A dead-letter queue holds work removed from ordinary delivery after a defined failure policy. A poison message repeatedly fails for the same reason. Redrive sends selected quarantined work through processing again. Treat quarantine as a recoverable operational state with an owner, retention deadline and reason. A dead-letter counter falling because records expired would be a loss incident.

```dot
"Importer" -> "Unsupported version"
"Unsupported version" -> "Immediate retry"
"Immediate retry" -> "Importer"
"Valid file" -> "Waiting"
```

## Separate policy from transport

`POST /imports` authenticates the instructor, stores a protected file reference and assigns an immutable import ID. Keep `attempt(id,count,nextTime,errorClass)` and `quarantine(id,schema,firstSeen,reason,reference)`. Reject invalid envelopes early. Retry transient I/O with bounded delays and jitter. A deterministic incompatibility can be parked immediately by application policy. A broker's automatic receive-count threshold may instead require repeated deliveries.

A worker transfers responsibility durably before acknowledging the original. Use broker-supported redirection with known guarantees or a database transition plus outbox. An operator's `GET /imports/{id}` exposes sanitized status. Restrict redrive, record who approved it, retain the original effect key and start with a small canary. Replaying all failures at once can reproduce the overload.

```dot
"Worker" -> "Temporary failure"
"Temporary failure" -> "Delayed retry" [label="budget left"]
"Temporary failure" -> "Quarantine" [label="exhausted"]
"Worker" -> "Quarantine" [label="bad schema"]
"Quarantine" -> "Review and canary"
```

## Worked example

Suppose 2,000 files/s arrive at peak with 1 KB envelopes. At 1% persistent failures, three total attempts per bad file add 40 attempts/s to the 2,000 first attempts. Quarantine receives 20 KB/s. If sustained for a day that is 1.728 GB plus metadata. Redriving those 1,728,000 files at 100/s takes 4.8 hours assuming all succeed and spare capacity exists.

The local scheduler advances logical time. It parks an unsupported version immediately, lets a temporary failure recover, exhausts a third file and then redrives only the repaired version. Fixed delays keep the trace repeatable.

## Implementation

Save as `hld-dlq.py` and run `python hld-dlq.py` with Python 3.11 or newer.

```python
from heapq import heappop, heappush

ready = [(0, name, 1) for name in ("A", "B", "C")]
parked, applied = {}, set()
supported = {1}
version = {"A": 2, "B": 1, "C": 1}

def drain():
    while ready:
        now, key, attempt = heappop(ready)
        if key in applied:
            continue
        if version[key] not in supported:
            parked[key] = "schema"
        elif key == "C" or (key == "B" and attempt == 1):
            if attempt < 3:
                heappush(ready, (now + 2 ** attempt, key, attempt + 1))
                continue
            parked[key] = "timeout"
        else:
            applied.add(key)
            parked.pop(key, None)
        print(now, key, attempt, parked.get(key, "applied"))

drain()
assert parked == {"A": "schema", "C": "timeout"}
supported.add(2)
for key, reason in list(parked.items()):
    if reason == "schema":
        heappush(ready, (10, key, 1))
drain()
assert applied == {"A", "B"} and parked == {"C": "timeout"}
print("outstanding", parked)
```

```text
0 A 1 schema
2 B 2 applied
6 C 3 timeout
10 A 1 applied
outstanding {'C': 'timeout'}
```

## Reading the result

A goes straight to review. B succeeds at time 2. C waits two then four units and stops at time 6. The schema change justifies retrying A only. Scheduling costs logarithmic time per delayed insertion or removal and linear storage in outstanding records. A production implementation persists attempts, receipts and status across restarts.

Alert on oldest unresolved age, reason distribution and expiry headroom. Avoid logging file contents. If each file is a delta against its predecessor, bypassing a failed file breaks ordering. Park that student's dependent sequence or rebuild from a complete snapshot. A broad dependency outage warrants pausing consumption before many healthy jobs reach quarantine.

## Interview questions

### Is a dead-letter queue a retry queue?

A retry queue schedules another normal attempt. Quarantine requires investigation or an explicit recovery policy after normal attempts stop.

### Why retain the original ID during redrive?

The first worker may have committed before losing its acknowledgement. An unchanged ID lets the receiver recognize completed work and avoid a duplicate effect.

### How would you choose retention?

Include detection time, on-call response, repair, controlled replay and safety margin. Verify how the broker measures message age across transfers and how long the referenced file remains available.

## Revision

Classify failure before spending attempts. Preserve evidence and recovery time, then replay the smallest repaired cohort under a rate limit.
