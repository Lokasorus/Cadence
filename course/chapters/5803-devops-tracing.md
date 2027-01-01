{"id": "devops-tracing", "p": "devops", "g": "DevOps and testing", "module": "Operations and reliability", "title": "Distributed traces with OpenTelemetry", "level": "Intermediate", "tags": ["Connect a client request to the database work it triggers", "Operations and reliability"], "prerequisites": "HTTP clients and structured logs", "related": ["devops-logs", "devops-mock-server"], "sources": {"Instrumentation | OpenTelemetry": "https://opentelemetry.io/docs/languages/python/instrumentation/", "Traces | OpenTelemetry": "https://opentelemetry.io/docs/concepts/signals/traces/", "opentelemetry.sdk.trace.export — OpenTelemetry Python documentation": "https://opentelemetry-python.readthedocs.io/en/latest/sdk/trace.export.html"}, "date": "2027-01-01"}

## Connect a client request to the database work it triggers

The planner reports a slow search. A client log shows one HTTP request. The catalogue server shows a lookup, but it handles many searches at once. Matching by timestamps produces several plausible candidates. A distributed trace carries a causal identifier across service boundaries so a developer can follow one operation through several components.

A trace contains spans. A span represents a timed operation with a span identifier, a trace identifier and often a parent span identifier. A CLIENT span represents an outgoing request. A SERVER span represents handling an incoming request. A database call can appear as a child of the server span. Sharing a trace ID groups work. Parent relationships explain which work triggered which other work.

## Propagate context through the actual protocol

OpenTelemetry can inject trace context into outgoing headers and extract it on the receiving side. The code chooses W3C Trace Context explicitly and sends the headers to a real loopback HTTP server on another thread. Start a server span with the extracted parent. A local exporter collects finished spans for inspection without a collector or external telemetry service.

The diagram shows the expected parent chain. The child lookup can finish before its parent. Sort by relationships when reconstructing a trace. Export order alone does not establish which span started first.

```dot
"Client span" -> "HTTP headers" [label="traceparent"]
"HTTP headers" -> "Server span" [label="extract"]
"Server span" -> "Lookup span"
"Lookup span" -> "In-memory exporter" [label="end"]
"Server span" -> "In-memory exporter"
"Client span" -> "In-memory exporter"
```

## Worked example

Send one request with propagation. The three spans should share one trace identifier. The server's parent should equal the client's span ID and the lookup's parent should equal the server's span ID. Repeat without the header. The response still returns Grid. This time the server creates another root and the exporter contains two trace IDs.

Install `python -m pip install opentelemetry-api==1.46.2 opentelemetry-sdk==1.46.2` in a clean environment. Use default sampling with no external instrumentation. The application records fixed operation names and no notes, user identifiers or raw query values.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
from http.client import HTTPConnection
from http.server import HTTPServer, BaseHTTPRequestHandler
from threading import Thread
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import SimpleSpanProcessor
from opentelemetry.sdk.trace.export.in_memory_span_exporter import InMemorySpanExporter
from opentelemetry.trace import SpanKind
from opentelemetry.trace.propagation.tracecontext import TraceContextTextMapPropagator

provider = TracerProvider()
sink = InMemorySpanExporter()
provider.add_span_processor(SimpleSpanProcessor(sink))
tracer = provider.get_tracer("planner.lab")
wire = TraceContextTextMapPropagator()

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass
    def do_GET(self):
        headers = {k.lower():v for k,v in self.headers.items()}
        context = wire.extract(headers)
        with tracer.start_as_current_span("serve",context=context,kind=SpanKind.SERVER):
            with tracer.start_as_current_span("lookup"):
                data = {"task":b"Grid"}["task"]
        self.send_response(200)
        self.end_headers()
        self.wfile.write(data)

with HTTPServer(("127.0.0.1",0),Handler) as server:
    thread = Thread(target=server.serve_forever)
    thread.start()
    try:
        for propagate in (True,False):
            sink.clear()
            with tracer.start_as_current_span("fetch",kind=SpanKind.CLIENT):
                headers = {}
                if propagate:
                    wire.inject(headers)
                client = HTTPConnection(*server.server_address,timeout=3)
                try:
                    client.request("GET","/task",headers=headers)
                    assert client.getresponse().read() == b"Grid"
                finally:
                    client.close()
            spans = {s.name:s for s in sink.get_finished_spans()}
            count = len({s.context.trace_id for s in spans.values()})
            assert len(spans) == 3 and count == (1 if propagate else 2)
            parent = spans["serve"].parent
            if propagate:
                assert parent.is_remote and parent.span_id == spans["fetch"].context.span_id
            else:
                assert parent is None
            assert spans["lookup"].parent.span_id == spans["serve"].context.span_id
            print("propagation",propagate,"traces",count)
    finally:
        server.shutdown()
        thread.join()
        provider.shutdown()
```

```text
propagation True traces 1
propagation False traces 2
```

## Reading the result

The difference is entirely in the request metadata. Missing propagation breaks observability even though the functional test passes. The server span here ends after constructing the payload, before writing the response. It excludes transmission time. Automated HTTP instrumentation can cover a broader lifecycle. State the timing boundary before interpreting a duration.

The two HTTP sides share a process and exporter for testing. In separate processes each would export to a compatible backend. Sampling reduces cost but can discard rare failures. Synchronous exporting simplifies deterministic tests and can add latency on a request path. Evaluate a bounded batch processor for deployed services.

## Interview questions

### Can a trace ID authorize a request?

No. It links observations. Use an independently verified application identity and avoid treating incoming trace fields as trusted user data.

### Why can summed span durations exceed total time?

Child spans overlap their parents, and parallel operations overlap one another. Inspect the critical path and the uncovered intervals before attributing latency.

### What if client and server both report spans but traces remain split?

Verify injection, header forwarding, matching propagation formats and extraction before starting the server span. If identifiers match locally, investigate sampling and exporter delivery separately.

## Revision

Propagate context explicitly. Assert parent IDs across the boundary. Test the missing-header case. Interpret timing and sampling before using traces as evidence.
