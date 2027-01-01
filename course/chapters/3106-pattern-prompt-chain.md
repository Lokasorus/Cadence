{"id": "pattern-prompt-chain", "p": "ai", "g": "Agentic AI", "title": "Prompt chaining", "level": "Intermediate", "tags": ["Build a chain with a checkable intermediate product", "Patterns"], "prerequisites": "Structured prompts, stage boundaries and validators", "related": ["prompt-chain", "tool-sequential", "agent-workflows"], "sources": {"Wu et al. · AI Chains": "https://arxiv.org/abs/2110.01691", "Anthropic · Building effective agents": "https://www.anthropic.com/engineering/building-effective-agents", "LangGraph · Workflows and agents": "https://docs.langchain.com/oss/python/langgraph/workflows-agents"}, "date": "2027-01-01", "module": "Patterns"}

## Build a chain with a checkable intermediate product

An assistant converts a lab announcement into a revision card. The answer must include the task and its due date. A single model call may produce a polished card while quietly changing a number. A prompt chain can separate extraction from writing so the date is verified before it becomes part of the final text.

In a chain, one stage produces an artifact consumed by the next. The artifact might be a list of quoted facts, a structured outline or a set of source IDs. Each stage has a narrower purpose than the original request. An explicit gate can stop the chain when an intermediate result fails its contract.

## Preserve the facts that later stages need

Keep the source and a reference to the relevant passage alongside extracted values. Check dates against actual calendar rules. A simple substring test for “March” cannot verify a specific day. After rendering, check that the final card still contains the verified fact. Moving an error downstream does not make it easier to detect unless the intermediate product remains available.

Separate the stage instruction from its data. The example uses a structured request object and deterministic local responders. They let us test what each prompt receives and what happens when an otherwise fluent response fails a gate. A live implementation could substitute model calls that accept the same contracts.

```dot
"Announcement" -> "Extract fields"
"Extract fields" -> "Verify against source"
"Verify against source" -> "Draft revision card"
"Draft revision card" -> "Check final fields"
"Check final fields" -> "Publish or reject"
```

## Worked example

The source names a lab task and an ISO date. Create an extraction prompt, validate the returned fields against the source and generate a one-line card. Inject a wrong date at extraction and a second wrong date after formatting. Count which stages ran in each case.

## Implementation

Save as `pattern-prompt-chain.py` and run `python pattern-prompt-chain.py` with Python 3.11 or newer.

```python
from datetime import date
import re

source = "Task: Graph lab\nDue: 2027-02-18"
calls = []

def respond(request):
    if request["step"] == "extract":
        return dict(line.split(": ", 1) for line in request["data"].splitlines())
    fields = request["data"]
    return f"{fields['Task']} | due {fields['Due']}"

def chain(text, model):
    first = {"step": "extract", "instruction": "Copy Task and Due verbatim.",
             "data": text}
    calls.append("extract")
    fields = model(first)
    if not isinstance(fields, dict) or set(fields) != {"Task", "Due"}:
        return "bad fields"
    if any(not isinstance(v, str) or not v.strip() for v in fields.values()):
        return "bad fields"
    if text.splitlines() != ["Task: " + fields["Task"], "Due: " + fields["Due"]]:
        return "unsupported extraction"
    try:
        day = date.fromisoformat(fields["Due"])
    except ValueError:
        return "bad date"
    if day.isoformat() != fields["Due"]:
        return "noncanonical date"
    second = {"step": "format", "instruction": "Return TASK | due DATE.",
              "data": dict(fields)}
    calls.append("format")
    card = model(second)
    required = re.escape(fields["Task"]) + r" \| due " + day.isoformat()
    return card if re.fullmatch(required, card) else "changed fact"

def flawed(request):
    result = respond(request)
    if request["step"] == "extract":
        return {**result, "Due": "2027-02-19"}
    return result

def bad_format(request):
    result = respond(request)
    return result.replace("18", "19") if isinstance(result, str) else result

print(chain(source, respond))
print(chain(source, flawed))
print(chain(source, bad_format))
print(calls)
assert calls.count("format") == 2
assert chain(source.replace("02-18", "02-30"), respond) == "bad date"
```

```text
Graph lab | due 2027-02-18
unsupported extraction
changed fact
['extract', 'format', 'extract', 'extract', 'format']
```

## Reading the result

The first chain produces the expected card. The incorrect extraction fails before formatting. The final case reaches formatting but the changed date fails the output check. An impossible February date fails calendar validation even though the extractor copied it faithfully. Source agreement and semantic validity are different properties.

The source grammar is intentionally rigid. A real announcement might include introductory text, several tasks and dates with time zones. Use source offsets and a richer schema in that setting. If the final representation is completely specified, a deterministic formatter can replace the second model call and rule out one source of error.

## Budget for error propagation

Every extra stage consumes context and latency. If two stages each succeed on ninety percent of their eligible inputs, and the second rate is measured on successful first-stage outputs, the joint success rate is 81 percent. Track which gate first rejected an artifact so additional stages can be justified by measured improvements.

## Interview questions

### How does chaining differ from rerunning a failed prompt?

Stages have different jobs and exchange a defined artifact. Retrying repeats a job when its result was unusable or unavailable.

### Why pass a copy of the fields to the formatter?

A component that mutates its input could otherwise alter the reference values used by the validator. Nested records may need stronger immutability guarantees.

### When should two stages be combined?

If the intermediate product cannot be checked or reused and separate calls add latency without improving measured quality, a single well-specified stage may be simpler.

## Revision

Define the artifact passed between stages, check evidence before continuing and validate the final representation. Remove model calls when a deterministic transformation is sufficient.
