{"id": "hld-logging", "p": "system", "g": "Production", "title": "Logging", "level": "Beginner", "tags": ["Reconstruct a failed save without collecting the document", "Production"], "prerequisites": "Request handling, JSON and bounded queues", "related": ["hld-secure-api", "hld-queues"], "sources": {"OWASP · Logging": "https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html", "OpenTelemetry · Observability primer": "https://opentelemetry.io/docs/concepts/observability-primer/"}, "date": "2027-01-01"}

## Reconstruct a failed save without collecting the document

A student reports that a note failed to save at 09:10. One service logged an exception without a request identifier. Another stored the entire request including the private note. Neither outcome is acceptable. A useful operational log should answer what the system attempted, where it happened and what result followed while collecting only the data required for that investigation.

A log record captures a discrete event. A structured event uses named, typed fields so a query can group failures by route, operation and deployment version. Severity expresses operational significance. A routine version conflict can be an expected result. A failure to persist an acknowledged change is a serious incident. Define these distinctions before adding statements to every function.

```dot
"Save API" -> "Unrelated console line"
"Storage" -> "Full request dump"
"Support" -> "No safe join key"
```

## Define an event contract and a delivery policy

Generate a request identifier inside the trusted boundary. For `PUT /notes/{id}` emit `event(time,request,operation,service,outcome,durationMs,release)` using a route template and a controlled set of outcomes. Pass the identifier to the storage adapter. Record occurrence time separately from collection time when events travel through a queue. Use UTC for timestamps and elapsed clocks for durations.

A local agent batches events to a collector. The collector validates the schema, restricts destination access and indexes the fields used by common queries. An authorized support query by request ID returns the timeline. Keep credentials, free text and document content out of normal telemetry at the source. An explicit field allowlist avoids accidentally collecting a newly added request property. A security audit stream may require stronger persistence, isolation and retention than diagnostic logs.

```dot
"Save API" -> "Approved event fields"
"Storage" -> "Approved event fields"
"Approved event fields" -> "Bounded buffer"
"Bounded buffer" -> "Collector"
"Collector" -> "Restricted request search"
```

## Worked example

At a peak of 4,000 requests/s and three 300-byte events per request, the collector receives 3.6 MB/s before compression. At 1,000 requests/s average, fourteen days consume about 1.09 TB of raw payload. A 36 MB process buffer covers only ten seconds at peak. A collector outage lasting minutes requires an explicit drop or spill policy.

This code serializes events into a bounded local queue. It deliberately fills the queue and counts the dropped diagnostic. The caller supplies only trusted internal fields to the formatter. A private body in the source request is never copied into the record.

## Implementation

Save as `hld-logging.py` and run `python hld-logging.py` with Python 3.11 or newer.

```python
import json
from queue import Queue, Full

pending = Queue(maxsize=2)
dropped = 0

def emit(request, service, outcome, elapsed):
    global dropped
    if service not in {"api", "store"} or outcome not in {"start", "conflict", "end"}:
        raise ValueError("unrecognized event")
    event = {"request": request["internal_id"], "op": "note.save",
             "service": service, "outcome": outcome, "ms": elapsed,
             "time": request["event_time"], "release": "v7"}
    line = json.dumps(event, sort_keys=True, separators=(",", ":"))
    try:
        pending.put_nowait(line)
    except Full:
        dropped += 1

request = {"internal_id": "req-7", "event_time": "2026-12-10T09:10:00Z",
           "body": "private fixture", "extra": "excluded"}
emit(request, "api", "start", 0)
emit(request, "store", "conflict", 7)
emit(request, "api", "end", 9)
events = []
while not pending.empty():
    line = pending.get_nowait()
    assert "private fixture" not in line and "excluded" not in line
    events.append(json.loads(line))
    pending.task_done()
print([(e["service"], e["outcome"]) for e in events if e["request"] == "req-7"])
assert dropped == 1
print("dropped", dropped)
```

```text
[('api', 'start'), ('store', 'conflict')]
dropped 1
```

## Reading the result

The join key connects the API start with a storage conflict. The missing end event is explained by the drop counter. A real counter should be exported through an independent metrics path. Encoding takes linear work in selected bytes. The queue bounds event count. Also bound field lengths to control actual memory. A single-threaded drain is sufficient for this fixture.

Monitor ingestion delay, dropped records, parse errors and retention cost. Limit access, protect transport and test removal procedures. Sampling routine successes can save space but preserve an unbiased way to measure request volume. A metric is cheaper for counting all failures. A distributed trace helps when nested timing across services matters.

## Interview questions

### Why prefer a route template in the operation field?

It keeps a bounded vocabulary for grouping and avoids placing personal identifiers or raw paths in indexed fields.

### Should every exception become a page?

Expected validation failures may need only counters. Page on actionable user impact or critical integrity failures, with log evidence available for diagnosis.

### What if losing a particular event is unacceptable?

Record the obligation durably with the business change and deliver it to a protected audit system. A best-effort in-memory diagnostic queue cannot provide that guarantee.

## Revision

Start with a support question, define a minimal schema and use a stable correlation ID. Make buffering, retention and lost telemetry visible.
