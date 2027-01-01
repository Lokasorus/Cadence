{"id": "llm-structured", "p": "ai", "g": "Generative AI", "title": "Structured outputs", "level": "Intermediate", "tags": ["Separate valid JSON from a correct application record", "LLMs"], "prerequisites": "JSON objects, typed fields and model generation", "related": ["llm-hallucinations", "llm-sampling"], "sources": {"Understanding JSON Schema · Object": "https://json-schema.org/understanding-json-schema/reference/object", "Understanding JSON Schema · Enumerated values": "https://json-schema.org/understanding-json-schema/reference/enum", "Python · JSON encoder and decoder": "https://docs.python.org/3/library/json.html", "OpenAI API · Structured model outputs": "https://platform.openai.com/docs/guides/structured-outputs"}, "date": "2027-01-01", "module": "LLMs"}

## Separate valid JSON from a correct application record

A model extracts a study task from a note. The application expects a title, a duration in whole minutes and an exact supporting excerpt. A paragraph may be understandable to a person but unusable to a typed interface. Structured generation specifies the shape a downstream consumer expects, making errors easier to detect and handle.

## Four separate acceptance checks

First confirm the response completed. A refusal or a length-limited response needs a separate path. Next parse the transport encoding. JSON accepts many values besides objects, and some parsers silently retain only the last occurrence of a repeated key. Then enforce the record schema, including required keys, types, ranges and whether extra fields are allowed. Finally check source support and business rules.

A constrained decoder can restrict the next tokens to continuations compatible with a grammar or supported schema. It changes the legal output space. It cannot tell whether an allowed number is the number stated in the source. Provider support for individual schema features varies. Keep the consumer contract and tests independent of the model.

## Design for uncertainty

A source may omit the duration entirely. Forcing a positive integer for every case can encourage unsupported guesses. Offer an explicit missing-data variant or route incomplete cases for review. The implementation below accepts only a narrow complete-task record and sends all other inputs to an error path. It never writes to a planner.

```dot
"Complete response" -> "Strict parse"
"Strict parse" -> "Keys and types"
"Keys and types" -> "Source checks"
"Source checks" -> "Accepted record"
"Source checks" -> "Needs review" [label="unsupported"]
```

## Worked example

Use a deliberately controlled language for a task sentence. Require the title and duration to reconstruct the supporting sentence exactly. Require that sentence to appear as a complete source line. This makes support independently testable. A title can be nonempty and a duration in range while the pair still disagrees with the evidence.

## Implementation

Save as `llm-structured.py` and run `python llm-structured.py` with Python 3.11 or newer.

```python
import json

source = "Read graphs for 25 minutes.\nReview trees for 10 minutes."

def unique(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("duplicate key")
        result[key] = value
    return result

def validate(raw):
    obj = json.loads(raw, object_pairs_hook=unique)
    if type(obj) is not dict or set(obj) != {"title", "minutes", "quote"}:
        raise ValueError("fields")
    title, minutes, quote = obj["title"], obj["minutes"], obj["quote"]
    if type(title) is not str or not 1 <= len(title.strip()) <= 60:
        raise ValueError("title")
    if type(minutes) is not int or not 1 <= minutes <= 180:
        raise ValueError("minutes")
    if quote != f"{title} for {minutes} minutes." or quote not in source.splitlines():
        raise ValueError("unsupported")
    return obj

good = dict(title="Read graphs", minutes=25, quote=source.splitlines()[0])
print(validate(json.dumps(good))["minutes"])
bad = [json.dumps({**good, "minutes": True}),
       json.dumps({**good, "minutes": 30}),
       json.dumps({**good, "extra": 1}),
       '{"minutes":10,"minutes":20}']
errors = []
for raw in bad:
    try:
        validate(raw)
    except ValueError as exc:
        errors.append(str(exc))
print(errors)
assert errors == ["minutes", "unsupported", "fields", "duplicate key"]
```

```text
25
['minutes', 'unsupported', 'fields', 'duplicate key']
```

## Reading the result

Python considers a Boolean an instance of integer for some checks. Requiring exact integer type prevents true from becoming one minute. The changed 30-minute response passes the range check and fails the source check. The duplicate is rejected while constructing the object, before a dictionary could erase the conflict.

The verifier recognizes one phrasing, so it may reject a correct paraphrase. Broader source matching needs a documented normalization policy or human review. A valid extraction also says nothing about whether the user wants to create an event now. Keep interpretation and action authorization separate.

## Test the contract

Build a labeled set with absent fields, malformed output, conflicting statements, valid alternatives and disallowed extra keys. Measure parse success, schema compliance and factual correctness separately. Include the rate of rejected correct records. A parser that rejects everything will otherwise appear to have perfect protection against false acceptance.

## Interview questions

### What can a JSON-only mode promise?

A syntax guarantee concerns the encoding. A parsed array or an object with unexpected fields can still violate a consumer's schema. Verify the specific output contract in use.

### Why avoid automatic coercion?

Converting a string, fraction or Boolean into an integer can change its meaning. Define conversions explicitly and report ambiguous cases rather than silently inventing precision.

### Should invalid output always be retried?

A truncated response might warrant a revised budget. Missing evidence cannot be repaired by repeatedly asking for the same fact. Classify the failure and cap attempts.

## Revision

Check completion, parse, validate the shape and verify meaning against evidence. A valid record can still require review before any action.
