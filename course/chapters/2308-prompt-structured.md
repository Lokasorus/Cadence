{"id": "prompt-structured", "p": "ai", "g": "Generative AI", "title": "Structured output", "level": "Intermediate", "tags": ["Specify a response schema that can express missing evidence", "Prompting"], "prerequisites": "JSON Schema, input validation and few-shot prompting", "related": ["llm-structured", "prompt-templates", "prompt-chain"], "sources": {"JSON Schema · Draft 2020-12": "https://json-schema.org/draft/2020-12", "Python jsonschema · Schema validation": "https://python-jsonschema.readthedocs.io/en/stable/validate/", "Understanding JSON Schema · Array": "https://json-schema.org/understanding-json-schema/reference/array", "Understanding JSON Schema · Object": "https://json-schema.org/understanding-json-schema/reference/object"}, "date": "2027-01-01", "module": "Prompting"}

## Specify a response schema that can express missing evidence

A note parser returns a list of tasks and their due dates. The first note has a clear date. The second says submit soon. A prompt that demands an ISO date for every task creates a conflict between filling the field and preserving uncertainty. The interface needs a representation for missing information.

## Define meaning before syntax

Choose a stable object with a tasks array. Each entry must include a nonempty title and a due field. A string represents an explicitly stated calendar date. A null value means a task exists but its exact date is absent. An empty list means no tasks were identified. Omitting the due field indicates a malformed record. These states require different behavior in a planner.

A JSON Schema expresses required properties, disallowed extras, list size and type alternatives. Date formats deserve care. A validator may treat format as an annotation unless a checker is enabled. Even a valid date can belong to the wrong task. A second stage must compare extracted facts with their source.

## Keep prompt and validator aligned

Give the model the same output contract that the application checks. Describe when to return null in the instruction. Use one example with a known date and another with missing information if this distinction is frequently missed. Keep the schema in a single application object so that a version change reaches both the prompt and the validator.

```dot
"Source note" -> "Extraction request"
"Shared schema" -> "Extraction request"
"Shared schema" -> "Local validator"
"Extraction request" -> "Candidate JSON"
"Candidate JSON" -> "Local validator"
"Local validator" -> "Check source support"
```

## Worked example

Build a Draft 2020-12 validator for up to five tasks. Activate date validation explicitly. Use a small set of response fixtures to distinguish a null date from an impossible date, a missing field and a well-formed invented date. The known source facts stand in for an independently reviewed answer key.

## Implementation

Install the example dependency in a virtual environment with `python -m pip install jsonschema==4.26.0`.

Save as `prompt-structured.py` and run `python prompt-structured.py` with Python 3.11 or newer.

```python
# dependency jsonschema==4.26.0
import json
from jsonschema import Draft202012Validator, FormatChecker

item = {
    "type": "object", "required": ["title", "due"],
    "additionalProperties": False,
    "properties": {
        "title": {"type": "string", "pattern": r"\S", "maxLength": 80},
        "due": {"type": ["string", "null"], "format": "date"}}}
schema = {
    "type": "object", "required": ["tasks"], "additionalProperties": False,
    "properties": {"tasks": {"type": "array", "maxItems": 5, "items": item}}}
Draft202012Validator.check_schema(schema)
validator = Draft202012Validator(schema, format_checker=FormatChecker())
prompt = "Use null for an unstated date. Return only JSON matching " + json.dumps(schema)
truth = {"Read": None, "Write": "2028-02-29"}

def grade(raw):
    obj = json.loads(raw)
    if not validator.is_valid(obj):
        return "schema"
    rows = obj["tasks"]
    found = {row["title"]: row["due"] for row in rows}
    return "ok" if len(found) == len(rows) and found == truth else "evidence"

expected = [{"title": key, "due": value} for key, value in truth.items()]
cases = [expected, [dict(title="Read", due="2027-02-29")],
         [dict(title="Read")], [dict(title="Read", due="2027-03-01"), expected[1]]]
result = [grade(json.dumps({"tasks": rows})) for rows in cases]
print(result)
assert result == ["ok", "schema", "schema", "evidence"]
assert validator.is_valid({"tasks": []}) and "null" in prompt
```

```text
['ok', 'schema', 'schema', 'evidence']
```

## Reading the result

The leap day in 2028 is valid. February 29 in 2027 fails the format check. Omitting due fails the required-field rule. Assigning a valid March date to Read passes the structural checks and fails only when compared with the known facts. An empty array is legal under the general schema but would omit both tasks in this particular evaluation.

This example assumes unique titles within a note and already completed JSON responses. If two tasks can share a title, supply stable source IDs or compare a multiset of task records. Handle parse errors, incomplete responses and refusals separately. Schema support during generation varies by provider, so test the accepted subset and retain the local check.

## Handle downstream uncertainty

A missing due date can trigger a clarification or an unscheduled draft. It must not become a guessed deadline. Track how often null is correctly used and how often it hides a date that was actually present. Include both cases in regression tests.

## Interview questions

### Why require a nullable field instead of making it optional?

Requiring it distinguishes an explicit unknown from a producer that omitted the field by mistake. This improves error reporting during integration.

### Does uniqueItems guarantee unique titles?

It compares complete array elements. Two objects with equal titles and different dates are distinct items. Enforce the chosen business identity separately.

### What should change when a downstream client expects a new field?

Version the schema and prompt together. Test old and new clients on representative examples and define a migration or compatibility rule before changing the producer.

## Revision

Make uncertainty representable, share the schema between construction and validation and grade evidence independently of structural validity.
