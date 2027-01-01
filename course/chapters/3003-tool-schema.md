{"id": "tool-schema", "p": "ai", "g": "Agentic AI", "title": "JSON Schema", "level": "Intermediate", "tags": ["Express mutually exclusive argument shapes in JSON Schema", "Tools"], "prerequisites": "JSON objects, types and function signatures", "related": ["tool-definitions", "llm-structured", "ai-records"], "sources": {"JSON Schema · Object constraints": "https://json-schema.org/understanding-json-schema/reference/object", "python-jsonschema · Schema validation": "https://python-jsonschema.readthedocs.io/en/stable/validate/", "OpenAI · Function calling": "https://platform.openai.com/docs/guides/function-calling"}, "date": "2027-01-01", "module": "Tools"}

## Express mutually exclusive argument shapes in JSON Schema

A study lookup accepts either a lesson ID or a title phrase. Passing neither leaves the server without a query. Passing both makes the result depend on which field a particular implementation happens to read first. The input contract should make one and only one interpretation valid.

JSON Schema describes constraints on JSON values. The object keyword `properties` states how known fields must look when present. It does not automatically make those fields required. The `required` list controls presence. The `additionalProperties` rule controls keys that are absent from the declared property set. A value of null is still a present value and must satisfy the declared type.

## Combine local constraints and alternatives

A schema under `oneOf` succeeds when exactly one alternative matches. Under `anyOf`, one or more matches are enough. For this lookup, one branch requires an ID and the other requires a phrase. A payload containing both satisfies both presence checks, so the outer oneOf rejects it. Put the shared property definitions at the object level where the closed set of keys is declared.

Check the schema itself before accepting requests. A malformed schema and an invalid request represent different faults. Providers may implement a restricted subset of JSON Schema for generation. The application can keep a more expressive local validator and publish two simpler tools if a provider cannot encode this choice.

```dot
"Decoded object" -> "Known fields and types"
"Known fields and types" -> "ID present"
"Known fields and types" -> "Phrase present"
"ID present" -> "Exactly one branch"
"Phrase present" -> "Exactly one branch"
"Exactly one branch" -> "Check catalog facts"
```

## Worked example

Accept lesson IDs of the form L followed by three digits. Allow a nonblank phrase up to forty characters. Test missing fields, conflicting fields, explicit null and an unknown key. Use a deliberately absent but well-formed lesson ID to show where database checks enter.

## Implementation

Install the required packages in a virtual environment with `python -m pip install jsonschema==4.26.0`.

Save as `tool-schema.py` and run `python tool-schema.py` with Python 3.11 or newer.

```python
# dependency jsonschema==4.26.0
from jsonschema import Draft202012Validator

schema = {
    "type": "object",
    "properties": {
        "id": {"type": "string", "pattern": "^L[0-9]{3}$", "maxLength": 4},
        "phrase": {"type": "string", "pattern": r"\S", "maxLength": 40}
    },
    "additionalProperties": False,
    "oneOf": [{"required": ["id"]}, {"required": ["phrase"]}]
}
Draft202012Validator.check_schema(schema)
validate = Draft202012Validator(schema)
catalog = {"L012": "Graph search", "L013": "Trees"}

def lookup(payload):
    issues = list(validate.iter_errors(payload))
    if issues:
        return "invalid"
    if "id" in payload:
        return catalog.get(payload["id"], "missing")
    query = payload["phrase"].strip().casefold()
    return sorted(name for name in catalog.values() if query in name.casefold())

cases = [{"id": "L012"}, {"phrase": " tree "}, {},
         {"id": "L012", "phrase": "graph"}, {"id": None},
         {"phrase": "   "}, {"id": "L012", "extra": True},
         {"id": "L999"}]
results = list(map(lookup, cases))
print(results)
assert results == ["Graph search", ["Trees"]] + ["invalid"] * 5 + ["missing"]
loose = dict(schema)
loose["anyOf"] = loose.pop("oneOf")
assert Draft202012Validator(loose).is_valid(cases[3])
```

```text
['Graph search', ['Trees'], 'invalid', 'invalid', 'invalid', 'invalid', 'invalid', 'missing']
```

## Reading the result

Both valid inputs pass their field constraints and one presence check. The empty object satisfies neither branch. The request with both fields satisfies two branches. Changing the composition rule to anyOf accepts that ambiguous request, which the final assertion demonstrates. The ID L999 is structurally valid yet absent from the catalog.

Use short, stable error categories when returning feedback to a model. A missing required field can often be corrected from the user's original request. A missing database record may require asking the learner for a different ID. Repeating malformed requests consumes tokens without changing the underlying evidence.

## Test boundary values

Include the exact maximum lengths and one character beyond them. Check non-ASCII phrases, whitespace-only strings and unexpected nested objects. If the application normalizes text before validation, verify that the validated representation is also the one passed to the handler. Limit raw input size before parsing large payloads.

## Interview questions

### Does a default in a schema populate missing fields?

In ordinary JSON Schema validation a default is an annotation. Apply application defaults explicitly or use a typed layer that documents its behavior.

### Why validate at runtime when generation is constrained?

The host may have other callers, different provider capabilities or a newer schema. Runtime validation establishes the contract at the execution boundary.

### Can a valid schema guarantee access to the requested lesson?

Shape checks establish that an identifier is well formed. Existence, ownership and publication status depend on current application state.

## Revision

Use required fields for presence and oneOf for exclusive shapes. Check the schema and requests independently, then verify facts that depend on the environment.
