{"id": "devops-logs", "p": "devops", "g": "DevOps and testing", "module": "Operations and reliability", "title": "Structured logs and correlation IDs", "level": "Beginner", "tags": ["Reconstruct one failed save from interleaved logs", "Operations and reliability"], "prerequisites": "Python dictionaries and HTTP requests", "related": ["devops-resources", "mern-trace"], "sources": {"Logs | OpenTelemetry": "https://opentelemetry.io/docs/concepts/signals/logs/", "Logging Cookbook — Python 3.12.16 documentation": "https://docs.python.org/3.12/howto/logging-cookbook.html", "logging — Logging facility for Python — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/logging.html"}, "date": "2027-01-01"}

## Reconstruct one failed save from interleaved logs

Two learners save tasks at nearly the same time. The service prints started, started, saved, failed. A support engineer cannot tell which operation failed or whether the database step ran twice. Adding the full task text would make the log easier to recognize at the cost of exposing private study notes. Record execution context and outcome instead.

A structured log is an event with named fields, consistent types and a documented meaning. A correlation identifier groups events for one operation. Generate it at a trusted entry point and propagate it to each component. For a retry, distinguish a stable business operation identifier from the identifier for a particular attempt. Otherwise counting log lines may inflate the number of user failures.

## Capture useful context without copying payloads

The local fixture uses compact request identifiers A and B. An actual service should generate suitably unique IDs. The event includes stage, outcome code, elapsed milliseconds and a sequence number. The code accepts a full input record but copies only the selected diagnostic fields into the output. It deliberately avoids headers, workspace identifiers and notes.

Trace the diagram along A's path. A begins first, B finishes first and a timeout affects A alone. The sequence number orders events within one process. A real distributed service also needs timestamps and trace context because independent hosts can emit logs out of order.

```dot
"Request A" -> "A start"
"Request B" -> "B start"
"A start" -> "A database wait"
"B start" -> "B saved 201"
"A database wait" -> "A failed 503"
"A failed 503" -> "Group by request"
```

## Worked example

A starts at zero milliseconds. B starts at five and completes at 25. A reaches its timeout at 120. Its elapsed time is 120 milliseconds. B's elapsed time is 20 milliseconds. Ordering by finish time alone reverses their starts. Filtering by request A should recover the start, dependency wait and failure in that order.

Include a synthetic note and a test session value in the raw data. Confirm neither appears in the emitted JSON. A final malformed event without a request key should be counted as rejected and kept out of A's timeline.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
from collections import defaultdict
import json, logging, io

sink = io.StringIO()
logger = logging.getLogger("planner")
logger.setLevel(logging.INFO)
logger.propagate = False
logger.addHandler(logging.StreamHandler(sink))
events = [
    dict(req="A",stage="start",time=0,note="private-fixture"),
    dict(req="B",stage="start",time=5,session="dummy-session"),
    dict(req="A",stage="db-wait",time=8),
    dict(req="B",stage="end",time=25,code=201),
    dict(req="A",stage="end",time=120,code=503),
    dict(stage="end",time=140)
]
starts, rejected = {}, 0
for seq,row in enumerate(events):
    key = row.get("req")
    if not key:
        rejected += 1
        continue
    if row["stage"] == "start":
        starts[key] = row["time"]
    elapsed = row["time"]-starts[key]
    logger.info(json.dumps(dict(request=key,seq=seq,stage=row["stage"],
                                elapsed_ms=elapsed,status=row.get("code"))))
    if row["stage"] == "end":
        del starts[key]
raw = sink.getvalue()
assert "private-fixture" not in raw and "dummy-session" not in raw
group = defaultdict(list)
for line in raw.splitlines():
    event = json.loads(line)
    group[event["request"]].append(event)
assert not starts and rejected == 1
assert [e["stage"] for e in group["A"]] == ["start","db-wait","end"]
for key in sorted(group):
    end = group[key][-1]
    print(key,end["status"],end["elapsed_ms"])
print("rejected",rejected)
```

```text
A 503 120
B 201 20
rejected 1
```

## Reading the result

The in-memory stream exercises actual JSON serialization and parsing. Each record is one line. The test assumes a valid start before each identified request and one terminal event. A production collector needs rules for duplicate or missing events, timeouts on retained context and bounded queues when storage slows down.

The 503 and preceding wait narrow the investigation to a dependency path. They cannot distinguish a connection pool queue from a slow database query. Add separate timing spans for those operations. Keep request IDs in logs for investigation and use bounded categories such as route and status for metric labels.

## Interview questions

### Why avoid using a learner ID as the correlation key?

One learner can issue several requests at once. A request identity avoids ambiguity and reduces unnecessary exposure of user data.

### How would you tell a retry from two distinct saves?

Carry an operation ID across retries and a separate attempt ID per request. Verify the durable effect by operation ID before reporting duplicate writes.

### What if logs disappear during an outage?

Monitor the logging path itself, retain a bounded fallback and use independent request metrics. Avoid blocking every user operation on a failing remote log destination.

## Revision

Choose a clear event schema. Propagate request identity. Allowlist diagnostic fields. Measure durations in named units and account for missing events.
