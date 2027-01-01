{"id": "ai-observability", "p": "ai", "g": "Generative AI", "title": "Observability", "level": "Intermediate", "tags": ["Trace a generated answer without recording the conversation", "Production"], "prerequisites": "Tracing, usage accounting and evaluation", "related": ["hld-tracing", "ai-tokens", "ai-evaluation"], "sources": {"OpenTelemetry · Python instrumentation": "https://opentelemetry.io/docs/languages/python/instrumentation/", "OpenTelemetry · Handling sensitive data": "https://opentelemetry.io/docs/security/handling-sensitive-data/", "OpenTelemetry · Generative AI conventions": "https://opentelemetry.io/docs/specs/semconv/gen-ai/"}, "date": "2027-01-01", "module": "Production"}

## Trace a generated answer without recording the conversation

A user reports that the first sentence appeared quickly but the rest of the explanation never arrived. A single total latency measurement cannot distinguish a slow retrieval step, a stalled generator, an interrupted stream or validation that rejected the final output. Observability should connect the stages of a request and provide enough detail to locate a failure.

## Decide what each signal answers

Metrics describe aggregate behavior. Count requests, incomplete streams, unsupported answers and tokens by a small set of dimensions such as model family and route. Histograms can reveal slow tails. Avoid unbounded labels such as individual request IDs or entire questions.

A trace represents one operation through a tree of spans. The root covers the user task. Child spans represent retrieval, generation and validation. A retry can have its own span under the same logical operation. Events mark important instants such as the first visible text. Structured logs can record a reason code and trace reference. Logging raw documents or full model responses by default is rarely necessary to explain a latency problem.

## Record a safe minimum

Select attributes explicitly. A request ID can link diagnostics without carrying the underlying prompt. Review exception messages and automatic capture settings because they can include sensitive arguments. Limit export destinations, access and retention. Ensure that a monitoring outage does not cause the normal answer path to block indefinitely.

```dot
"Study answer span" -> "Retrieve span"
"Study answer span" -> "Generate span"
"Study answer span" -> "Validate span"
"Generate span" -> "First text event"
"Generate span" -> "Usage totals"
```

## Worked example

Construct a real OpenTelemetry trace in memory. The generation span has an event for the first visible text and an output count. The retrieval span records how many passages survived. The validation span records a categorical result. Use application-defined attributes to keep this demonstration independent of evolving provider-specific semantic conventions.

## Implementation

Install the example dependency in a virtual environment with `python -m pip install opentelemetry-sdk==1.46.2`.

Save as `ai-observability.py` and run `python ai-observability.py` with Python 3.11 or newer.

```python
# dependency opentelemetry-sdk==1.46.2
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import SimpleSpanProcessor
from opentelemetry.sdk.trace.export.in_memory_span_exporter import InMemorySpanExporter

exporter = InMemorySpanExporter()
provider = TracerProvider()
provider.add_span_processor(SimpleSpanProcessor(exporter))
tracer = provider.get_tracer("study.example")

with tracer.start_as_current_span("answer") as root:
    root.set_attribute("study.route", "retrieval")
    with tracer.start_as_current_span("retrieve") as span:
        span.set_attribute("study.passages", 2)
    with tracer.start_as_current_span("generate") as span:
        span.add_event("first_visible_text")
        span.set_attribute("study.output_tokens", 34)
    with tracer.start_as_current_span("validate") as span:
        span.set_attribute("study.verdict", "supported")

spans = {s.name: s for s in exporter.get_finished_spans()}
parent = spans["answer"].context
allowed = {"study.route", "study.passages", "study.output_tokens", "study.verdict"}
for name in sorted(spans):
    item = spans[name]
    print(name, sorted(item.attributes))
    assert set(item.attributes) <= allowed
    assert item.context.trace_id == parent.trace_id
    if name != "answer":
        assert item.parent.span_id == parent.span_id
assert spans["generate"].events[0].name == "first_visible_text"
assert len(spans) == 4
provider.shutdown()
```

```text
answer ['study.route']
generate ['study.output_tokens']
retrieve ['study.passages']
validate ['study.verdict']
```

## Reading the result

The four spans share one trace ID and each stage has the correct parent. The example prints names and approved keys so repeated executions can be compared without depending on random identifiers or clock readings. One span per stage makes a dictionary keyed by name safe here. Real requests can include multiple model attempts, so preserve every span and its unique ID.

The instrumentation measures actual span lifetimes but the workload values are fixtures. A first-text event should be recorded when the application receives or displays usable output according to the chosen definition. It should not be triggered by an empty network frame.

## Diagnose a regression

Compare queue time, retrieval duration, first-text delay, generation duration and validation failures by release. A rising output length can explain slow completion even if token throughput is unchanged. Correlate anonymous trace samples with offline quality evaluations. Avoid sampling only successful requests or averages will hide the failing cases.

## Interview questions

### Why can child durations add up to more than the root?

Concurrent retrieval or tool calls can overlap in wall time. Summing their durations measures work across branches, not the elapsed length of the critical path.

### Can a trace show whether an answer is correct?

It shows which stages ran and what checks were recorded. Accuracy still needs a trusted reference, observed outcome or reviewed evaluation. A successful API call alone is insufficient.

### Why use a local exporter here?

It lets the program verify parent relationships and attribute selection without sending records anywhere. A deployed exporter needs separate batching, failure and privacy controls.

## Revision

Trace each attempt under its logical request, mark first useful output and store only approved metadata. Interpret latency and answer quality with separate signals.
