{"id": "agentprod-otel", "p": "ai", "g": "Agentic AI", "title": "OpenTelemetry", "level": "Advanced", "tags": ["Trace parallel tool calls with OpenTelemetry", "Production"], "prerequisites": "Trace trees and async context propagation", "related": ["agentprod-tracing", "ai-observability", "parallel-tools"], "sources": {"OpenTelemetry · Python instrumentation": "https://opentelemetry.io/docs/languages/python/instrumentation/", "Python · Coroutines and tasks": "https://docs.python.org/3/library/asyncio-task.html"}, "date": "2027-01-01", "module": "Production"}

## Trace parallel tool calls with OpenTelemetry

An agent queries course availability and seat capacity concurrently. The trace should show one parent operation and two sibling tool calls. If context is lost when the work moves into tasks, the tool spans can appear as unrelated requests. If one sibling accidentally becomes the parent of the other, the trace hints at a dependency that never existed.

The OpenTelemetry API provides tracing operations. An SDK provider creates and processes spans. A processor sends finished spans to an exporter. Choosing an in-memory exporter makes the recorded relationships observable during a unit test and avoids a network dependency.

## Carry the current context

Starting a span as current makes it the default parent for work launched within its scope. Python asynchronous tasks inherit context at creation. Create both child tasks while the request span is active. Keep task-local scopes small and close the parent after the children finish. A separate process requires explicit propagation at a trusted boundary.

Record low-cardinality attributes such as operation type and outcome. Use status to flag failed operations and distinguish them from ordinary domain outcomes. An empty search may be valid. An unavailable backend may require fallback and independent reporting.

```dot
"agent.request" -> "lookup.capacity"
"agent.request" -> "lookup.schedule"
"lookup.capacity" -> "memory exporter" [label="error"]
"lookup.schedule" -> "memory exporter" [label="ok"]
"memory exporter" -> "verify common parent"
```

## Worked example

Two local lookups yield control once. The capacity dependency is unavailable. Its span records an error while the parent returns a partial response with no invented seat count. The test compares identities directly without publishing random trace IDs or depending on the order in which tasks finish.

## Implementation

Install the required packages in a virtual environment with `python -m pip install opentelemetry-sdk==1.46.2`.

Save as `agentprod-otel.py` and run `python agentprod-otel.py` with Python 3.11 or newer.

```python
# dependency opentelemetry-sdk==1.46.2
import asyncio
from opentelemetry.trace import Status, StatusCode
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import SimpleSpanProcessor
from opentelemetry.sdk.trace.export.in_memory_span_exporter import InMemorySpanExporter

provider = TracerProvider()
sink = InMemorySpanExporter()
provider.add_span_processor(SimpleSpanProcessor(sink))
tracer = provider.get_tracer("study.tools")

async def lookup(kind):
    with tracer.start_as_current_span("lookup." + kind) as span:
        await asyncio.sleep(0)
        if kind == "capacity":
            span.set_status(Status(StatusCode.ERROR, "unavailable"))
            return None
        span.set_status(Status(StatusCode.OK))
        return "Monday"

async def request():
    with tracer.start_as_current_span("agent.request") as root:
        results = await asyncio.gather(lookup("schedule"), lookup("capacity"))
        root.set_attribute("study.partial", None in results)
        return results

try:
    assert asyncio.run(request()) == ["Monday", None]
    spans = sink.get_finished_spans()
    root, = [s for s in spans if s.parent is None]
    children = [s for s in spans if s.parent is not None]
    assert len(children) == 2 and root.attributes["study.partial"]
    for s in sorted(children, key=lambda x: x.name):
        assert s.parent.span_id == root.context.span_id
        assert s.context.trace_id == root.context.trace_id
        print(s.name, s.status.status_code.name)
finally:
    provider.shutdown()
```

```text
lookup.capacity ERROR
lookup.schedule OK
```

## Reading the result

Both spans belong to the same trace and refer to the same immediate parent. Only capacity reports an error. The parent records partial success as an application attribute. If both values were essential, the product policy could mark the parent failed and suppress the answer.

The simple processor exports synchronously and the memory sink retains every finished span in this tiny run. Long-running services should use bounded buffering, export timeouts and a deliberate sampling policy. Keep telemetry failures isolated from the main request. Test propagation separately for queues, thread pools and remote requests because their context behavior can differ.

## Interview questions

### Why inspect identifiers rather than indentation in a viewer?

Identifiers provide a stable, machine-checkable assertion about actual relationships. Display order can vary with time and export batching.

### Why sort only for printing?

Concurrent completion is nondeterministic. The relationship is the invariant, so the test need not impose a scheduling order.

### What does a missing child span imply?

Sampling, lost context, export failure or a skipped operation can all produce a gap. Compare local instrumentation and operation receipts before concluding the tool never ran.

## Revision

Start tasks inside their parent context, record bounded outcome metadata and verify actual relationships with an in-memory exporter.
