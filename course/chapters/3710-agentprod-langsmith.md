{"id": "agentprod-langsmith", "p": "ai", "g": "Agentic AI", "title": "LangSmith", "level": "Advanced", "tags": ["Inspect a LangSmith run tree entirely locally", "Production"], "prerequisites": "Nested calls and trace metadata", "related": ["agentprod-tracing", "fw-langchain", "agentprod-tool-eval"], "sources": {"LangSmith · Custom instrumentation": "https://docs.langchain.com/langsmith/annotate-code", "LangSmith · Programmatic tracing configuration": "https://docs.langchain.com/langsmith/trace-without-env-vars", "LangSmith · RunTree reference": "https://reference.langchain.com/python/langsmith/run_trees/RunTree"}, "date": "2027-01-01", "module": "Production"}

## Inspect a LangSmith run tree entirely locally

A course assistant returns an empty answer. Did retrieval find no documents, did a filter remove them, or did the writer ignore valid evidence? A final string cannot answer that question. A nested trace can show the inputs and outputs of each stage, along with their parent-child relationships.

In LangSmith a run represents one instrumented operation. The root run groups the work for a request. Child runs can represent retrievers, tools or model calls. Useful stable names reveal the role of each step across many executions. Put a policy version or dataset split in metadata so an investigator can compare like runs.

## Control collection explicitly

The traceable decorator instruments a function and records a run under the active tracing context. The pinned Python SDK supports local tracing, allowing inspection in memory without sending runs to a hosted project. A run tree is still data. Avoid passing real notes or credentials to an instrumented function unless collection, access and retention have been reviewed.

A retriever span should show whether candidates existed. The parent can then report the number it accepted. Keep extraction and generation separate when a combined step would hide the failure location.

```dot
"assistant run" -> "retriever child"
"retriever child" -> "candidate count"
"candidate count" -> "answer" [label="one"]
"candidate count" -> "abstain" [label="zero"]
```

## Worked example

Instrument a synthetic two-entry catalogue. One call finds a public note and another misses. We use local tracing, supply a loopback client configuration with automatic batching disabled and never call a remote endpoint. Assertions inspect the current run while the parent is active.

## Implementation

Install the required packages in a virtual environment with `python -m pip install langsmith==0.18.5`.

Save as `agentprod-langsmith.py` and run `python agentprod-langsmith.py` with Python 3.11 or newer.

```python
# dependency langsmith==0.18.5
from langsmith import Client, traceable, tracing_context
from langsmith.run_helpers import get_current_run_tree

notes = {"cache":"N1", "queue":"N2"}

@traceable(name="catalogue", run_type="retriever")
def retrieve(topic):
    if topic not in notes:
        return []
    return [{"id":notes[topic]}]

@traceable(name="study", run_type="chain")
def answer(topic):
    root = get_current_run_tree()
    hits = retrieve(topic)
    child, = root.child_runs
    assert child.parent_run_id == root.id
    assert child.trace_id == root.trace_id
    assert child.end_time is not None and child.error is None
    assert child.outputs["output"] == hits
    label = hits[0]["id"] if hits else "abstain"
    print(root.name, child.name, child.run_type, len(hits), label)
    return label

client = Client(api_url="http://127.0.0.1:1", auto_batch_tracing=False)
with tracing_context(enabled="local", client=client,
                     metadata={"policy":"catalogue-v1"}):
    assert answer("cache") == "N1"
    assert answer("sort") == "abstain"
assert get_current_run_tree() is None
```

```text
study catalogue retriever 1 N1
study catalogue retriever 0 abstain
```

## Reading the result

The two calls each create a new root with one child. The second child completes normally and contains an empty result. The failure to answer is therefore an intentional abstention following a retrieval miss. A tool exception would have a different diagnostic signature. The final assertion checks that the tracing context has unwound.

Use fixtures like this to verify trace shape before enabling any export. Decorators can capture function arguments and return values. To minimize exposure, instrument sanitized wrappers and configure appropriate input and output processing. For hosted deployments separately verify connectivity, sampling, deletion policy and access permissions. None of those are exercised by a local run tree.

## Interview questions

### Why check both parent and trace identifiers?

Trace identity groups the overall request. The parent identifies the immediate operation that launched this child and exposes incorrectly nested instrumentation.

### Why avoid naming spans after user questions?

Dynamic names make comparisons difficult and can disclose private text in dashboards. A stable role name supports grouping.

### Does a clean trace prove a good answer?

It shows recorded execution and errors. Outcome quality still needs a rubric, reference evidence or an independent check.

## Revision

Name runs by role, inspect the child that owns the failing stage and validate instrumentation locally before any external export.
