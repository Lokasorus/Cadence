{"id": "tool-execution", "p": "ai", "g": "Agentic AI", "title": "Execution", "level": "Intermediate", "tags": ["Execute a validated request through a fixed registry", "Tools"], "prerequisites": "Function dispatch, typed inputs and tool selection", "related": ["tool-calling", "tool-schema", "agent-action"], "sources": {"OpenAI Agents SDK · Tools": "https://openai.github.io/openai-agents-python/tools/", "LangChain · Tools": "https://docs.langchain.com/oss/python/langchain/tools", "OpenAI Agents SDK · Guardrails": "https://openai.github.io/openai-agents-python/guardrails/"}, "date": "2027-01-01", "module": "Tools"}

## Execute a validated request through a fixed registry

A catalog assistant has selected a tool and produced an argument object. The next component has a very different responsibility. It must determine whether the requested operation exists, whether this reader may use it, whether the data is valid and whether the result can be returned to the decision process. A tool executor owns these checks.

Use a registry that maps a published name to a handler and its contract. This lets a model select among a finite set of operations. Keep application objects such as database connections and the current account on the host side. The handler should receive the trusted context separately from the proposed arguments.

## Validate the output too

A data service can change a field type, omit a required property or add unrelated information. Even if the input request was perfect, forwarding that raw result can break the next step. Check the returned record against a small output contract. For the lesson summary, the decision component needs a title and a positive duration. It has no use for unrelated profile or storage metadata.

Decide what the caller can learn from a failure. An unknown operation and a disallowed operation can use the same outward status. Return a controlled category for invalid fields or service failures. Keep detailed diagnostics within the host and avoid constructing an answer from data that failed validation.

```dot
"Named request" -> "Registry and permissions"
"Registry and permissions" -> "Validate inputs"
"Validate inputs" -> "Run scoped handler"
"Run scoped handler" -> "Validate output"
"Validate output" -> "Bounded result"
"Validate output" -> "Service error"
```

## Worked example

Build an executor with one read-only operation. Its context lists the active library and available operations. A fixture includes a service record with a negative duration. Verify that invalid arguments and disallowed operations stop before invoking the handler. Distinguish a missing record from an invalid service response.

## Implementation

Install the required packages in a virtual environment with `python -m pip install pydantic==2.14.4`.

Save as `tool-execution.py` and run `python tool-execution.py` with Python 3.11 or newer.

```python
# dependency pydantic==2.14.4
from dataclasses import dataclass
from pydantic import BaseModel, ConfigDict, Field, ValidationError

class Contract(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")

class Input(Contract):
    lesson: str = Field(pattern=r"^L[0-9]{2}$", max_length=3)

class Output(Contract):
    title: str = Field(min_length=1, max_length=60)
    minutes: int = Field(gt=0)

@dataclass(frozen=True)
class Context:
    library: str
    allowed: frozenset

records = {("main", "L01"): {"title": "Heaps", "minutes": 8},
           ("main", "L02"): {"title": "Trees", "minutes": -1}}
calls = []

def read(ctx, args):
    calls.append(args.lesson)
    return records.get((ctx.library, args.lesson))

registry = {"lesson_info": (Input, read, Output)}

def execute(ctx, name, payload):
    if name not in registry or name not in ctx.allowed:
        return "unavailable"
    request, handle, response = registry[name]
    try:
        args = request.model_validate(payload)
    except ValidationError:
        return "bad arguments"
    raw = handle(ctx, args)
    if raw is None:
        return "missing"
    try:
        return response.model_validate(raw).model_dump()
    except ValidationError:
        return "invalid service result"

ctx = Context("main", frozenset({"lesson_info"}))
for key in ["L01", "L02", "L03", "bad"]:
    print(execute(ctx, "lesson_info", {"lesson": key}))
locked = Context("main", frozenset())
assert execute(locked, "lesson_info", {"lesson": "L01"}) == "unavailable"
assert calls == ["L01", "L02", "L03"]
```

```text
{'title': 'Heaps', 'minutes': 8}
invalid service result
missing
bad arguments
```

## Reading the result

Three reads reach the handler. The first comes back as a validated dictionary. The second fails the positive-duration constraint and the third has no record. The malformed ID and the request lacking permission trigger no reads. A regression test checks the actual call history because a correct error message alone cannot prove a handler was skipped.

This exercise assumes a well-formed outer request with a string operation name. A real adapter should validate the envelope and cap its size before dispatch. The in-memory handler cannot time out. A network handler needs a deadline and explicit exception mapping. If the operation can change state, an invalid response still leaves the possibility that the effect happened.

## Interview questions

### Why not pass every input field through to the handler?

The handler may accept options that the model must never control. A narrow record keeps those choices with the application and detects unexpected arguments.

### Where does the library identifier come from?

The host derives it from the current authenticated session and selected workspace. Check access to the specific resource as well as permission to invoke the operation.

### What should be measured in the executor?

Record validation failures, denied operations, handler latency and invalid outputs separately. The resulting breakdown shows whether failures occur before, during or after execution.

## Revision

Resolve a published operation through a controlled registry. Keep trusted context separate, validate both directions and verify that rejected requests cause no handler calls.
