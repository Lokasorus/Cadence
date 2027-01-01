{"id": "fw-llamaindex", "p": "ai", "g": "Agentic AI", "title": "LlamaIndex", "level": "Intermediate", "tags": ["Route retrieval evidence through LlamaIndex Workflow events", "Frameworks"], "prerequisites": "Async functions, retrieved passages and source IDs", "related": ["rag-citations", "agent-workflows", "pattern-rag"], "sources": {"LlamaIndex · Workflows": "https://developers.llamaindex.ai/python/framework/module_guides/workflow/", "LlamaIndex · Workflow introduction": "https://developers.llamaindex.ai/python/workflows/", "Gao et al. · Enabling large language models to generate text with citations": "https://arxiv.org/abs/2305.14627"}, "date": "2027-01-01", "module": "Frameworks"}

## Route retrieval evidence through LlamaIndex Workflow events

A course assistant must answer a factual question with a quote and a source ID. If no evidence is found, it should request a narrower question. A workflow can represent a successful search and an empty search as different event types, making the alternate paths visible in the program.

LlamaIndex supports event-driven workflows in which a step consumes an event and can produce another event. A start event carries the input. Custom event types carry intermediate payloads. A stop event returns the result to the caller. The framework uses step declarations and annotations to route events between handlers.

## Design an evidence event

A retrieval step should carry enough information for the next step to cite the selected source. Passing a bare string loses document identity. An evidence record can include a passage, the document revision and a page. Keep the empty branch distinct from a response that happens to contain an empty string.

In this demonstration, a local word matcher performs retrieval. The aim is to test event routing and attribution through the actual Workflow runtime. The retrieval function can later be replaced by a vector retriever without changing the downstream event contract, provided it preserves source identity and checks authorization.

```dot
"StartEvent with question" -> "Retrieval step"
"Retrieval step" -> "Evidence event"
"Retrieval step" -> "Missing event"
"Evidence event" -> "Cite source"
"Missing event" -> "Request detail"
"Cite source" -> "StopEvent"
"Request detail" -> "StopEvent"
```

## Worked example

Build two custom event types and three decorated workflow steps. The catalog contains one passage per subject. Require exactly one matching subject so a broad question cannot silently select an arbitrary citation. Run the workflow for a supported question, an absent subject and an ambiguous query.

## Implementation

Install the required packages in a virtual environment with `python -m pip install llama-index-core==0.14.26 llama-index-workflows==2.26.1`.

Save as `fw-llamaindex.py` and run `python fw-llamaindex.py` with Python 3.11 or newer.

```python
# dependency llama-index-core==0.14.26 llama-index-workflows==2.26.1
# environment agents
import asyncio
import re
from llama_index.core.workflow import Event, StartEvent, StopEvent, Workflow, step

catalog = {
    "queue": ("notes-v2-p3", "A queue serves the earliest arrival first."),
    "stack": ("notes-v2-p5", "A stack removes the newest item first.")
}

class Evidence(Event):
    source: str
    quote: str

class Missing(Event):
    count: int

class Tutor(Workflow):
    @step
    async def search(self, ev: StartEvent) -> Evidence | Missing:
        terms = set(re.findall(r"[a-z]+", ev.question.lower()))
        found = [row for topic, row in catalog.items() if topic in terms]
        if len(found) != 1:
            return Missing(count=len(found))
        key, passage = found[0]
        return Evidence(source=key, quote=passage)

    @step
    async def cite(self, ev: Evidence) -> StopEvent:
        return StopEvent(result=f"{ev.quote} [{ev.source}]")

    @step
    async def clarify(self, ev: Missing) -> StopEvent:
        message = "No source" if ev.count == 0 else "Choose one subject"
        return StopEvent(result=message)

async def main():
    tutor = Tutor(timeout=5, verbose=False)
    outputs = []
    for question in ["Explain a queue", "Explain trees", "Queue or stack?"]:
        outputs.append(await tutor.run(question=question))
    print(*outputs, sep="\n")
    assert outputs[0].endswith("[notes-v2-p3]")
    assert outputs[1:] == ["No source", "Choose one subject"]

asyncio.run(main())
```

```text
A queue serves the earliest arrival first. [notes-v2-p3]
No source
Choose one subject
```

## Reading the result

The queue query produces an Evidence event containing the stored sentence and its reference. Only the citation step consumes that type. The absent and ambiguous cases both produce Missing events, but their counts lead to different messages. Each workflow invocation completes with one stop result.

The event classes validate the shape of their fields. They cannot establish that a sentence is true or that a reader may see a private source. The fixture uses public synthetic examples and literal subject words. A plural such as queues would require normalization or another retrieval strategy. Evaluate that component separately from the workflow wiring.

## Extend to real retrieval

Use a retriever that returns source nodes and metadata. Convert checked nodes into evidence events and preserve document versions through synthesis. If several events are emitted for one question, define a join rule before generating a final answer. A single completed worker need not represent the entire evidence set. Limit the number of retrieved passages and handle a slow source explicitly.

## Interview questions

### Why define a separate event for an empty search?

It carries the reason for clarification without fabricating a quote or an empty citation. Downstream handlers can declare exactly which result they require.

### How does this differ from a LangGraph state update?

This program passes typed event payloads between steps. The earlier LangGraph exercise routes using fields in a shared state graph. Both designs can represent the same task with different coordination choices.

### What should stay constant when changing retrievers?

Preserve the evidence contract, source checks and behavior for missing or ambiguous results. Then measure any change in retrieval quality on held-out questions.

## Revision

Use typed events to make evidence and missing results distinct. Keep attribution through every stage and test the actual workflow independently of a model provider.
