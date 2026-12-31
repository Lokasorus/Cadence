{"id": "hld-tracing", "p": "system", "g": "Production", "title": "Tracing", "level": "Intermediate", "tags": ["Follow a single slow request across a process boundary", "Production"], "prerequisites": "HTTP, request lifecycles and elapsed time", "related": ["hld-monitoring", "hld-logging"], "sources": {"OpenTelemetry · Traces": "https://opentelemetry.io/docs/concepts/signals/traces/", "OpenTelemetry · Python instrumentation": "https://opentelemetry.io/docs/languages/python/instrumentation/", "W3C · Trace Context": "https://www.w3.org/TR/trace-context/"}, "date": "2027-01-01"}

## Follow a single slow request across a process boundary

A search result takes 420 milliseconds. The gateway reports 400 milliseconds waiting for search. Search reports 310 milliseconds waiting for retrieval. Adding all three numbers gives 1,130 milliseconds, far longer than the user waited. These durations overlap. The relationship between operations matters as much as their individual times.

A trace groups operations for one piece of work. A span records a named operation with start and end times, attributes, status and an identity. Parent links express nesting across calls. A trace ID connects the whole execution. Each span has a distinct span ID. Independent tasks can overlap, and a batch can link to several initiating traces without choosing one parent as the cause of every item.

```dot
"Gateway duration" -> "Separate log"
"Search duration" -> "Separate log"
"Retrieval duration" -> "Separate log"
"Separate log" -> "No nesting information"
```

## Propagate context across a transport

A request reaches `GET /search`. The gateway opens a server span and a client span for its downstream call. The client injects trace context into transport headers. A receiving service extracts that context and opens a server span with the remote parent. A collector stores `span(traceId,spanId,parentId,name,start,end,status)`. A trace query reconstructs the relationships even if export order differs from execution order.

The W3C traceparent format carries version, trace identity, parent identity and flags. A received trace identifier is metadata, never a credential. At external boundaries decide whether to accept, link or restart untrusted traces. Avoid putting search terms, tokens or raw user data in attributes and baggage. For background work persist only approved context and represent fan-in with links when needed.

```dot
"Gateway server" -> "Search client"
"Search client" -> "Trace context header"
"Trace context header" -> "Search server"
"Search server" -> "Index lookup"
"Search server" -> "Permissions lookup"
```

## Worked example

If retrieval takes 310 ms and a permissions check takes 120 ms in parallel, the joint wait can be close to 310 ms plus scheduling and joining overhead. A sequential implementation would spend about 430 ms. In a 420 ms trace find the longest chain of dependent work before choosing what to optimize.

At 5,000 requests/s with eight 600-byte spans each, full export produces 24 MB/s. Keeping 5% of traces with uniform head sampling averages 1.2 MB/s, about 104 GB/day before indexing. Tail sampling can retain interesting outcomes but requires buffering and grouping spans before deciding.

## Implementation

Install the example dependency in a virtual environment with `python -m pip install opentelemetry-sdk==1.46.2`.

Save as `hld-tracing.py` and run `python hld-tracing.py` with Python 3.11 or newer.

```python
# dependency opentelemetry-sdk==1.46.2
from opentelemetry import context, trace
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import SimpleSpanProcessor
from opentelemetry.sdk.trace.export.in_memory_span_exporter import InMemorySpanExporter
from opentelemetry.trace.propagation.tracecontext import TraceContextTextMapPropagator

provider = TracerProvider()
exporter = InMemorySpanExporter()
provider.add_span_processor(SimpleSpanProcessor(exporter))
tracer = provider.get_tracer("catalog")
propagator = TraceContextTextMapPropagator()
headers = {}

with tracer.start_as_current_span("gateway", kind=trace.SpanKind.SERVER):
    with tracer.start_as_current_span("outbound", kind=trace.SpanKind.CLIENT):
        propagator.inject(headers)
        remote = propagator.extract(headers, context=context.Context())
        with tracer.start_as_current_span("search", context=remote,
                                         kind=trace.SpanKind.SERVER):
            with tracer.start_as_current_span("index") as span:
                span.set_attribute("index.family", "courses")

spans = {s.name: s for s in exporter.get_finished_spans()}
assert len({s.context.trace_id for s in spans.values()}) == 1
assert spans["search"].parent.is_remote
for child, parent in [("outbound", "gateway"), ("search", "outbound"), ("index", "search")]:
    assert spans[child].parent.span_id == spans[parent].context.span_id
    print(parent, "to", child)
provider.shutdown()
```

```text
gateway to outbound
outbound to search
search to index
```

## Reading the result

The carrier is a local dictionary. Extraction starts from an empty context so the remote parent comes from the header. The SDK generates actual IDs and exports four finished spans in memory. The assertions verify identities instead of printing random values. Indexing n spans by ID takes expected linear time and space. Names are unique only in this fixture.

Production instrumentation should batch export, bound queues and monitor dropped spans. Look for missing parent links, clock skew and sampling bias. An unsampled request still needs reliable metrics. For a small single-process script, coarse timers may answer the question with less overhead.

## Interview questions

### Why are child durations sometimes greater in total than the parent duration?

Sibling work may overlap. Summing nested or parallel durations double-counts time. Inspect start and end relationships and actual dependencies.

### What breaks when a queue drops trace context?

The worker may begin a new trace, hiding its relationship to the original request. Carry a bounded context or an approved link through the message envelope.

### Can sampled traces estimate the service's exact error ratio?

Selective retention can overrepresent failures and random sampling has uncertainty. Use complete eligible-request counters for the objective and traces for explanation.

## Revision

Carry context over the wire, verify parent links and interpret overlapping work carefully. Bound collection cost and protect telemetry as application data.
