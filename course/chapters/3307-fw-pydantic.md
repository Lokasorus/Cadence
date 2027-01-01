{"id": "fw-pydantic", "p": "ai", "g": "Agentic AI", "title": "PydanticAI", "level": "Intermediate", "tags": ["Retry an invalid structured answer with PydanticAI", "Frameworks"], "prerequisites": "Pydantic models, schema validation and retries", "related": ["tool-schema", "pattern-correction", "llm-structured"], "sources": {"Pydantic AI · Unit testing": "https://ai.pydantic.dev/testing/", "Pydantic · Model validation": "https://docs.pydantic.dev/latest/concepts/models/", "Pydantic · JSON Schema": "https://docs.pydantic.dev/latest/concepts/json_schema/"}, "date": "2027-01-01", "module": "Frameworks"}

## Retry an invalid structured answer with PydanticAI

A tutor asks for a study recommendation with a lesson ID and duration. The UI expects an integer from one to thirty minutes. A model may produce valid JSON containing a negative duration. Decoding JSON succeeds while the recommendation remains unusable. The application needs an output contract that expresses more than syntax.

PydanticAI can use a Pydantic model as the output type of an agent. The runtime obtains a structured response and validates it before delivering a typed result to the application. A recoverable validation failure can become feedback to the model for another attempt. The application sets a retry limit so a persistent failure cannot loop indefinitely.

## Exercise the validation path

The Python library provides a FunctionModel for deterministic testing. A callback receives messages and information about the tools offered to the model. In the default structured tool-output mode, choose the supplied output tool and return a tool call containing a proposed object. Deliberately violate a field constraint on the first call.

In this pinned version the next callback receives field validation feedback in a ToolReturnPart. Verify that feedback is actually present before returning the corrected response. Counting calls alone would leave open the possibility that the runtime simply repeated an identical request. Test both the field values and the type of the returned object.

```dot
"Agent request" -> "FunctionModel"
"FunctionModel" -> "Output tool arguments"
"Output tool arguments" -> "Pydantic validation"
"Pydantic validation" -> "Retry feedback"
"Retry feedback" -> "FunctionModel"
"Pydantic validation" -> "Typed result"
```

## Worked example

Use the slim Python distribution with no external provider. The first proposed duration is zero, and the corrected duration is twelve. Restrict the lesson identifier to two known options and refuse additional fields. The fixture verifies that a retry prompt appears before the corrected output is sent.

## Implementation

Install the required packages in a virtual environment with `python -m pip install pydantic-ai-slim==2.85.0 pydantic==2.14.4`.

Save as `fw-pydantic.py` and run `python fw-pydantic.py` with Python 3.11 or newer.

```python
# dependency pydantic-ai-slim==2.85.0 pydantic==2.14.4
# environment agents
import os
os.environ["PYDANTIC_AI_NO_BANNER"] = "1"
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field
from pydantic_ai import Agent
from pydantic_ai.models.function import FunctionModel
from pydantic_ai.messages import ModelResponse, ToolReturnPart, ToolCallPart

class Suggestion(BaseModel):
    model_config = ConfigDict(extra="forbid")
    lesson: Literal["queues", "trees"]
    minutes: int = Field(strict=True, ge=1, le=30)

observed = []

def generate(messages, info):
    feedback = any(isinstance(p, ToolReturnPart) and isinstance(p.content, list)
                   and any(err.get('loc') == ['minutes'] for err in p.content)
                   for m in messages for p in m.parts)
    observed.append(feedback)
    output = info.output_tools[0]
    args = {"lesson": "queues", "minutes": 12 if feedback else 0}
    return ModelResponse(parts=[ToolCallPart(output.name, args)])

agent = Agent(FunctionModel(generate), output_type=Suggestion, retries=1)
run = agent.run_sync("Recommend one short lesson")
print(run.output.model_dump())
print("feedback by call", observed)
assert observed == [False, True]
assert isinstance(run.output, Suggestion)
assert run.output.minutes == 12
```

```text
{'lesson': 'queues', 'minutes': 12}
feedback by call [False, True]
```

## Reading the result

The first call sees no validation feedback and returns zero. The duration constraint rejects it. The agent then supplies retry feedback, which the callback detects. The second object passes and becomes a Suggestion instance. The application can access named fields without parsing prose or recovering JSON from a Markdown fence.

An accepted record still needs semantic verification. A lesson might exist but take twenty-five minutes instead of twelve. Check current catalog facts, access and any learner constraints separately. A strict integer also prevents permissive coercion from hiding a string when the contract requires a number.

## Keep retries bounded and diagnosable

Use a small test set with malformed fields, missing evidence, unknown lesson identifiers and persistent failures. Record the invalid field category and attempts consumed. Avoid storing complete user prompts in validation logs. In a live deployment, repeated model calls affect latency and token cost even when the final answer is valid. A deterministic catalog lookup can often supply the factual duration directly.

## Interview questions

### Why inspect the retry message in a test?

It confirms that validation feedback reaches the model. A second call without useful feedback might repeat the same malformed value.

### Does validation guarantee the recommendation is useful?

It checks the declared structure and constraints. Relevance to the learner and accuracy against the catalog require additional evidence.

### When should a validation failure go back to the user?

If a required choice cannot be derived from available information, ask the learner. Retrying generation cannot supply missing intent reliably.

## Revision

Use a typed output contract, test the actual feedback path and verify semantic facts after structural validation. Set a finite recovery budget.
