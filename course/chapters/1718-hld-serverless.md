{"id": "hld-serverless", "p": "system", "g": "Production", "title": "Serverless", "level": "Intermediate", "tags": ["Scale event handlers within the database budget", "Production"], "prerequisites": "Queues, retries and durable state", "related": ["hld-cloud", "hld-delivery", "hld-backpressure"], "sources": {"AWS Lambda · Best practices": "https://docs.aws.amazon.com/lambda/latest/dg/best-practices.html", "AWS · At-least-once delivery": "https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/standard-queues-at-least-once-delivery.html", "Azure Architecture Center · Bulkhead": "https://learn.microsoft.com/en-us/azure/architecture/patterns/bulkhead"}, "date": "2027-01-01"}

## Scale event handlers within the database budget

A learning app imports assignment scores from classroom devices. Thousands of events appear after an exam, followed by long quiet periods. A permanently large worker fleet sits idle for most of the day. A function service can start execution environments in response to demand and remove idle ones. The provider manages servers while the application still owns delivery guarantees, data consistency, cost and downstream capacity.

An invocation is one execution with a deadline, resource allocation and input. A cold start includes initializing a new environment and loading application dependencies. A warm environment may reuse clients and configuration. Reuse is opportunistic. Storing the only copy of a receipt or a user's mutable state in a process global breaks when events are handled by different instances.

```dot
"Exam finishes" -> "Large event burst"
"Large event burst" -> "Unbounded functions"
"Unbounded functions" -> "Database connection limit"
```

## Give every event an independent recovery decision

`POST /score-imports` authenticates the device, validates its course and stores an operation with a stable event ID. A queue triggers batches. The handler commits `score(eventId,student,points)` under a unique event ID and reports only the records needing retry when the event source supports partial batch responses. Configure that capability on the integration. Otherwise a failed batch can reappear in full.

`GET /score-imports/{id}` reports applied or unresolved status from durable records. Separate permanently invalid inputs into a protected review path. Limit function concurrency so the busiest path cannot exhaust database connections. Allow time for a response before the invocation deadline and choose a queue visibility period consistent with processing and retry settings. Ordered queues also require preserving order after the first failure.

```dot
"Queue batches" -> "Bounded invocations"
"Bounded invocations" -> "Unique score rows"
"Bounded invocations" -> "Failed IDs only"
"Failed IDs only" -> "Retry queue"
"Retry queue" -> "Bounded invocations"
```

## Worked example

At 2,000 records/s and ten records per full batch, invocations arrive at 200/s. Mean duration of 250 ms implies about 50 active executions in steady state. If the store permits only 40 handler connections and each invocation holds one for its lifetime, ideal capacity is 160 batches/s. A minute at peak accumulates 24,000 records. With 700-byte envelopes that backlog needs 16.8 MB. Incoming payload is 1.4 MB/s.

The example uses an unordered batch and a SQLite table in a temporary file. A transient failure affects only one record. A later invocation opens a fresh connection and sees the same committed state, standing in for a remote durable store. A real function's local temporary disk cannot provide this guarantee across environments.

## Implementation

Save as `hld-serverless.py` and run `python hld-serverless.py` with Python 3.11 or newer.

```python
import sqlite3
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory

def handle(path, records, unavailable):
    failed = []
    with closing(sqlite3.connect(path)) as db:
        for record in records:
            key = record["messageId"]
            try:
                if key in unavailable:
                    raise TimeoutError
                with db:
                    db.execute("""INSERT INTO scores VALUES(?,?,?)
                        ON CONFLICT(event) DO NOTHING""",
                        (record["event"], record["student"], record["points"]))
            except TimeoutError:
                failed.append({"itemIdentifier": key})
    return {"batchItemFailures": failed}

with TemporaryDirectory() as directory:
    path = Path(directory) / "scores.db"
    with closing(sqlite3.connect(path)) as db:
        db.execute("CREATE TABLE scores(event TEXT PRIMARY KEY,student TEXT,points INT)")
    records = [dict(messageId=f"m{i}", event=f"e{i}", student="s", points=i)
               for i in (1, 2, 3)]
    first = handle(path, records, {"m2"})
    print(first)
    assert first["batchItemFailures"] == [{"itemIdentifier": "m2"}]
    print(handle(path, [records[1]], set()))
    handle(path, records, set())
    with closing(sqlite3.connect(path)) as db:
        totals = db.execute("SELECT count(*),sum(points) FROM scores").fetchone()
        assert totals == (3, 6)
        print(totals)
```

```text
{'batchItemFailures': [{'itemIdentifier': 'm2'}]}
{'batchItemFailures': []}
(3, 6)
```

## Reading the result

The retry response identifies the transport record m2. The durable uniqueness rule uses e2, the business event ID. A full replay still yields three scores. The example assumes validated immutable event bodies. Production should reject mismatched repeats, handle storage exceptions and respect the specific platform response contract. With indexed receipts, b records require approximately O(b log n) lookup work.

Measure cold starts, throttles, oldest event age, connection saturation and cost per completed import. Limit function permissions to required resources. For steady high utilization or long-running processes with expensive startup, a bounded pool of long-lived workers may be easier to operate.

## Interview questions

### Why distinguish event ID from message ID?

A producer can publish the same business event more than once with different transport identifiers. Use the broker ID for retry reporting and the domain ID for effects.

### Can a larger batch always improve throughput?

It amortizes startup and connection work, but increases per-invocation time, memory and the amount of work exposed to retries. Test realistic payload distributions.

### How should concurrency respond to database saturation?

Cap new work at the tested downstream budget, buffer within a defined retention limit and increase capacity only after measuring the actual bottleneck.

## Revision

Treat execution environments as replaceable, keep outcomes durable and return the smallest safe retry unit. Size concurrency from downstream limits.
