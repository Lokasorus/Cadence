{"id": "ai-records", "p": "ai", "g": "Generative AI", "title": "Structured outputs", "level": "Intermediate", "tags": ["Validate a generated record before it reaches the planner", "Production"], "prerequisites": "JSON validation, typed models and HTTP responses", "related": ["llm-structured", "prompt-structured", "ai-api"], "sources": {"Pydantic · Model validation": "https://docs.pydantic.dev/latest/concepts/models/", "Understanding JSON Schema · Object": "https://json-schema.org/understanding-json-schema/reference/object", "OpenAI API · Structured model outputs": "https://platform.openai.com/docs/guides/structured-outputs"}, "date": "2027-01-01", "module": "Production"}

## Validate a generated record before it reaches the planner

A planning assistant extracts a title, start minute and end minute from a note. The output contains integers within the allowed range. It also schedules the event to end before it begins. A field-by-field schema can accept the types while missing a relationship between fields. Production validation needs to check both the individual values and the object as a whole.

## Separate the stages of acceptance

First confirm that the provider completed the generation and returned the expected response type. Handle refusal, cancellation and truncation outside the object parser. Next decode the payload exactly once. Apply a local schema that rejects unknown fields and unwanted coercion. Check cross-field invariants and evidence membership separately. Only then construct a proposed application object.

A proposal is not a command to save. The schedule might conflict with an existing event, the current user may lack permission or the application may require confirmation. Check those conditions against current authoritative state at the moment of action. A valid draft can safely be shown for review while remaining ineligible for an automatic write.

## Keep compatibility explicit

A version field lets the consumer select the correct schema. Reject unsupported revisions instead of guessing how fields changed. When migrating from a time string to a numerical interval, specify the timezone, the origin of minute zero and whether endpoints are inclusive. This exercise uses minutes within one already selected day, with an exclusive end.

```dot
"Completed payload" -> "Strict field types"
"Strict field types" -> "Check start and end"
"Check start and end" -> "Verify source ID"
"Verify source ID" -> "Draft for review"
"Check start and end" -> "Reject invalid interval"
```

## Worked example

Use a Pydantic model with strict mode and forbidden extra keys. A schedule starts at minute 540 and ends at 570, giving a thirty-minute interval. Try a string where an integer is required, an inverted interval, an extra flag, a missing source and an interrupted response. Return a stable category to the caller without echoing raw invalid data.

## Implementation

Install the example dependency in a virtual environment with `python -m pip install pydantic==2.14.4`.

Save as `ai-records.py` and run `python ai-records.py` with Python 3.11 or newer.

```python
# dependency pydantic==2.14.4
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, ValidationError, model_validator

class Draft(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid", str_strip_whitespace=True)
    revision: Literal["v1"]
    title: str = Field(min_length=1, max_length=80)
    start: int = Field(ge=0, lt=1440)
    end: int = Field(gt=0, le=1440)
    source: str = Field(min_length=1)

    @model_validator(mode="after")
    def ordered(self):
        if self.end <= self.start:
            raise ValueError("empty or reversed interval")
        return self

def accept(done, obj, allowed):
    if not done:
        return "incomplete"
    try:
        draft = Draft.model_validate(obj)
    except ValidationError:
        return "invalid"
    if draft.source not in allowed:
        return "unverified"
    return f"review {draft.end-draft.start} minutes"

good = dict(revision="v1", title="Trees", start=540, end=570, source="S1")
cases = [good, dict(good, start="540"), dict(good, end=520),
         dict(good, save=True), dict(good, source="S9")]
results = [accept(True, row, {"S1"}) for row in cases]
print(results)
print(accept(False, good, {"S1"}))
assert results == ["review 30 minutes", "invalid", "invalid", "invalid", "unverified"]
assert accept(True, dict(good, title=" "), {"S1"}) == "invalid"
```

```text
['review 30 minutes', 'invalid', 'invalid', 'invalid', 'unverified']
incomplete
```

## Reading the result

The strict validator rejects the string 540 before it can become a number. The interval validator catches the reversed endpoints. The extra save flag cannot alter the host's behavior. A recognized source ID means the passage was available for this request. The application must still verify that its contents actually support the proposed title and time.

A provider's constrained output mechanism may support only a subset of schema features. A Python validator that compares two fields cannot generally be assumed to run inside generation. Retain the local check and test representative payloads at both boundaries.

## Recover predictably

A malformed draft may justify a bounded regeneration request with a concise validation message. An unsupported version should go to a compatible consumer or trigger a controlled upgrade. Missing evidence needs retrieval or clarification. Track failure categories separately to avoid repeatedly spending tokens on a problem that retries cannot resolve.

## Interview questions

### Why reject extra fields?

A producer could start emitting fields with misleading action semantics. An explicit contract detects drift early and prevents accidental forwarding into a downstream write operation.

### Can the model's schema establish authorization?

It can restrict the shape of an identifier. The host must check current identity, permissions and the resource referenced by that identifier.

### Why keep an exclusive end time?

Adjacent intervals can meet at a boundary without overlapping. The duration becomes end minus start, and an end of 1440 closes the current day under this simplified convention.

## Revision

Check completion, strict types, field relationships and supporting evidence. Keep draft validation separate from permission to perform an action.
