{"id": "ai-llmops", "p": "ai", "g": "Generative AI", "title": "LLMOps", "level": "Advanced", "tags": ["Trace a deployed answer back to a tested system revision", "Production"], "prerequisites": "Experiment tracking, release controls and corpus versioning", "related": ["prompt-version", "ai-evaluation", "ai-deploy", "rag-storage"], "sources": {"MLflow · Agents and LLMs": "https://mlflow.org/docs/latest/genai/", "MLflow · Prompt registry": "https://mlflow.org/docs/latest/genai/prompt-registry/", "OpenAI API · Evaluation best practices": "https://platform.openai.com/docs/guides/evaluation-best-practices"}, "date": "2027-01-01", "module": "Production"}

## Trace a deployed answer back to a tested system revision

An assistant's answers deteriorate after a retrieval update. The model checkpoint and application code have not changed. A release registry that tracks only the model name cannot identify the source of the regression. LLM operations extends experiment and deployment management to the entire configuration that produces an answer.

## Define the release unit

Record immutable identifiers for the application, prompt, model, tokenizer, decoding policy, retrieval snapshot, embedding model, tools and response schema. A run record links that configuration to a dataset, scoring rubric and measured results. An environment alias such as production selects an approved revision for new requests. Traces should carry the resolved revision so later investigations can reconstruct the path.

Different pieces evolve at different rates. Changing a document index can require reevaluating answer freshness and citation support. Changing an embedding model requires compatible query and index representations. A schema change can break the client even if response accuracy improves. Test the combination that will actually serve requests.

## Avoid stale approval

A passing result for one configuration should not approve a later edit. Tie the evaluation to the candidate's immutable identity and required suite version. Block promotion on missing results or incompatible versions. Use a compare-and-set check on the current alias to keep another release from being silently overwritten by a reviewer who tested against an older baseline.

```dot
"Release manifest" -> "Run fixed evaluation"
"Run fixed evaluation" -> "Evidence for revision"
"Evidence for revision" -> "Check active baseline"
"Check active baseline" -> "Move alias"
"Move alias" -> "Trace resolved release"
"Trace resolved release" -> "Monitor or roll back"
```

## Worked example

Register two candidate releases with the same model and prompt but different retrieval snapshots. The first new snapshot has a passing evaluation, and the next has none. Attempt to publish the unevaluated candidate, then publish the tested one. Simulate a stale deployment job trying to overwrite the active revision. Finally restore the approved original.

## Implementation

Save as `ai-llmops.py` and run `python ai-llmops.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Release:
    model: str
    prompt: str
    corpus: str
    encoder: str
    index_encoder: str
    schema: str

registry = {
    key: Release("teacher-3", "v5", corpus, "E1", "E1", "answer-2")
    for key, corpus in [("r1", "notes-10"), ("r2", "notes-11"), ("r3", "notes-12")]}
passed = {("r1", "suite-7"), ("r2", "suite-7")}
events = []
active = "r1"

def publish(expected, candidate, suite="suite-7"):
    global active
    if active != expected:
        return "stale baseline"
    if (candidate, suite) not in passed:
        return "missing evaluation"
    release = registry[candidate]
    if release.encoder != release.index_encoder or release.schema != "answer-2":
        return "incompatible"
    events.append((active, candidate, suite))
    active = candidate
    return "published"

print(publish("r1", "r3"))
print(publish("r1", "r2"))
request_revision = active
print(publish("r1", "r1"))
print(publish("r2", "r1"))
print("served", request_revision, registry[request_revision].corpus)
assert active == "r1" and len(events) == 2
assert publish("r1", "r2", "suite-8") == "missing evaluation"
```

```text
missing evaluation
published
stale baseline
published
served r2 notes-11
```

## Reading the result

The untested snapshot never becomes active. The release job expecting r1 sees that another job already published r2 and stops. After rollback, a trace recorded during r2 still resolves to notes-11. Keeping historical configurations is essential for understanding a specific answer even when the current alias points somewhere else.

The exercise uses a single process and assumes the dictionaries are maintained by a trusted publisher. In production enforce append-only revisions and atomically update the alias and audit record in durable storage. Repeating revision names after a rollback can hide intermediate changes from a simple name comparison. Add a monotonically increasing alias generation when those changes matter.

## Close the operational loop

Monitor task outcomes, latency, token usage, retrieval coverage, refusals and incident reports by revision. Select approved samples for review, translate confirmed failures into reproducible cases and run them before the next release. Version the evaluator itself. A changed grader can shift scores even when candidate outputs are byte-for-byte identical.

## Interview questions

### Why is a prompt registry alone insufficient?

A prompt depends on the model, context construction, schema and external data. The same text can produce different behavior when those surrounding components change.

### Can you always restore a previous release?

Only if its data, access rules and interfaces remain valid. A retired snapshot may contain revoked information. Verify eligibility and compatibility again before switching.

### What should happen to a newly discovered failure?

Preserve a minimal approved reproduction, link it to the active revision and classify the failing stage. Add a regression check and evaluate the proposed repair against existing capabilities.

## Revision

Version the full answering system, bind evaluation to immutable releases, protect alias changes and preserve enough trace metadata to investigate earlier outputs.
