{"id": "prompt-version", "p": "ai", "g": "Generative AI", "title": "Versioning", "level": "Intermediate", "tags": ["Reproduce an answer after a prompt changes", "Prompting"], "prerequisites": "Prompt templates, evaluation and immutable records", "related": ["prompt-templates", "prompt-eval"], "sources": {"OpenAI API · Prompting": "https://platform.openai.com/docs/guides/prompting", "OpenAI API · Evaluation best practices": "https://platform.openai.com/docs/guides/evaluation-best-practices"}, "date": "2027-01-01", "module": "Prompting"}

## Reproduce an answer after a prompt changes

A release changes the instruction from summarize the assignment to include all due dates. A week later the team sees more invented dates. The text change is an obvious suspect. The retrieval index and decoding configuration also changed that week. Without a record of what each request actually used, the team cannot separate these effects.

A prompt revision should identify the instruction text, role layout and field definitions. An execution manifest binds that revision to a model identifier, decoding settings, output schema and retrieval snapshot. An evaluation record adds the case-set revision and grading policy. Keep mutable deployment names such as current separate from immutable version records.

## Resolve once per request

At request start read the current alias and resolve it to one immutable manifest. Carry that manifest through retries and related stages. Otherwise an update halfway through the request could combine a new prompt with an old parser. Record approved identifiers in traces and keep private input content under an explicit retention policy.

For an experiment intended to isolate one wording change, compare manifests field by field. Hold other values constant. When changing a schema intentionally, test producer and consumer compatibility together. A successful rollback of prompt text alone cannot restore an index that has been overwritten.

```dot
"Release alias" -> "Manifest v1"
"Release alias" -> "Manifest v2" [label="promote"]
"Manifest v1" -> "In-flight request"
"Manifest v2" -> "New requests"
"Evaluation gate" -> "Release alias"
```

## Worked example

Register two prompt revisions under the same model, evidence snapshot and schema. Capture a request using v1. Promote v2 only after a fixture evaluation reports zero unsupported dates and a minimum coverage level. Confirm the old request still renders v1. Move the alias back and check that v2 remains available for investigation.

## Implementation

Save as `prompt-version.py` and run `python prompt-version.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass, replace, fields

@dataclass(frozen=True)
class Manifest:
    template: str
    model: str
    schema: str
    index: str
    temperature: float

versions = {}
def register(key, manifest):
    if key in versions:
        raise ValueError("immutable revision")
    versions[key] = manifest

v1 = Manifest("Summarize the task.", "local-1", "task-2", "notes-8", 0.)
v2 = replace(v1, template="Report only dates stated in the task.")
register("v1", v1)
register("v2", v2)
diff = [f.name for f in fields(v1) if getattr(v1, f.name) != getattr(v2, f.name)]
assert diff == ["template"]

def promote(current, candidate, grades):
    if candidate not in versions:
        raise KeyError(candidate)
    if grades["unsupported"] or grades["coverage"] < .9:
        return current
    return candidate

active = "v1"
in_flight = versions[active]
fail = {"unsupported": 1, "coverage": .95}
passed = {"unsupported": 0, "coverage": .92}
assert promote(active, "v2", fail) == "v1"
active = promote(active, "v2", passed)
print(in_flight.template, versions[active].template)
assert in_flight is v1 and active == "v2"
active = "v1"
print("rollback", active, sorted(versions))
try:
    register("v1", v2)
except ValueError as error:
    print(error)
```

```text
Summarize the task. Report only dates stated in the task.
rollback v1 ['v1', 'v2']
immutable revision
```

## Reading the result

The request holds a reference to the original frozen manifest. Changing the active name affects future lookups while preserving the earlier request. The grade fixtures exercise the promotion rule. They are illustrative inputs and provide no measured evidence for the quality of either sentence. A production gate must bind real evaluation results to the candidate ID and the exact evaluation suite.

## Roll out a change

Store versions durably with write controls. Use an atomic alias update so concurrent releases cannot silently overwrite one another. Start with a small population, track unsupported claims and response time by revision, and keep a compatible previous version ready. Retain both success and failure examples under the applicable data policy.

Reproduction is limited by mutable dependencies. A hosted model alias can point to a newer service version. A fixed prompt and temperature alone cannot guarantee identical output. Capture precise model and retrieval identifiers where possible and compare behavior on a stable replay set.

## Interview questions

### Why version the parser separately?

A new schema can change null handling or field names even when the prompt text stays the same. A consumer mismatch can look like a model regression.

### Can a rollback undo earlier actions?

It changes how future requests are handled. Already written records or sent notifications require their own reconciliation or compensating process.

### What should a comparison report include?

Name both manifests, the changed fields, the dataset and rubric revisions, paired metrics, important regressions and the release decision. Keep exact inputs accessible only to authorized reviewers.

## Revision

Separate immutable revisions from deployment aliases. Resolve once, evaluate the exact artifact and preserve a compatible rollback path.
