{"id": "tool-definitions", "p": "ai", "g": "Agentic AI", "title": "Tool definitions", "level": "Intermediate", "tags": ["Design a tool contract that guides both selection and execution", "Tools"], "prerequisites": "Python signatures, records and function calling", "related": ["tool-calling", "agent-autonomy", "llm-structured"], "sources": {"Anthropic · Writing effective tools for agents": "https://www.anthropic.com/engineering/writing-tools-for-agents", "LangChain · Tools": "https://docs.langchain.com/oss/python/langchain/tools", "Python · Inspecting signatures": "https://docs.python.org/3/library/inspect.html", "Pydantic · JSON Schema": "https://docs.pydantic.dev/latest/concepts/json_schema/"}, "date": "2027-01-01", "module": "Tools"}

## Design a tool contract that guides both selection and execution

A team exposes a function called `process` with a single string argument. One developer expects it to find lessons. Another expects it to save notes. A model sees neither intention clearly. An ambiguous interface shifts important decisions into interpretation of free text and makes useful error reporting difficult.

A tool definition describes when an operation should be selected, what inputs it needs and what it returns. Use a name that identifies the operation and resource. Describe limits and important exclusions. A read-only lesson search should say it searches published titles and returns matching identifiers. A separate operation can read a lesson's body when that is needed.

## Keep the definition synchronized

The schema sent to a model and the Python function invoked by the host are two representations of one interface. If the handler renames a parameter, the model may continue to send a perfectly valid request under the old definition. Generating a schema from a typed input record removes one source of drift. A startup check can also bind an example input to the actual callable.

Keep runtime context such as the current account, connection and cancellation token outside model-selected arguments. The host can supply them separately. The response should use stable fields, clear units and an explicit indication that results were truncated. A description of a limit is useful to the model, while executable validation enforces the limit.

```dot
"Typed input" -> "Published schema"
"Typed input" -> "Runtime validation"
"Handler signature" -> "Startup check"
"Published schema" -> "Tool selection"
"Tool selection" -> "Runtime validation"
"Runtime validation" -> "Bounded results"
```

## Worked example

Create a catalog search tool whose input is a phrase and an optional limit from one through five. Generate its JSON Schema from a Pydantic model and inspect the function signature at registration. Return stable IDs and a continuation flag. Show that a renamed handler parameter is caught before a request arrives.

## Implementation

Install the required packages in a virtual environment with `python -m pip install pydantic==2.14.4`.

Save as `tool-definitions.py` and run `python tool-definitions.py` with Python 3.11 or newer.

```python
# dependency pydantic==2.14.4
import inspect
from pydantic import BaseModel, ConfigDict, Field, ValidationError

class Search(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True, str_strip_whitespace=True)
    phrase: str = Field(min_length=1, max_length=60, description="Words in a title")
    limit: int = Field(default=2, ge=1, le=5, description="Maximum results")

titles = {"t1": "Graph search", "t2": "Graph coloring", "t3": "Graph paths"}

def find_titles(phrase, limit):
    rows = [{"id": key, "title": title} for key, title in sorted(titles.items())
            if phrase.casefold() in title.casefold()]
    return {"items": rows[:limit], "more": len(rows) > limit}

def register(handler):
    params = inspect.signature(handler)
    params.bind(**{field: None for field in Search.model_fields})
    spec = {
        "name": "find_titles",
        "description": "Search published titles only. Returns IDs, titles and a more flag.",
        "parameters": Search.model_json_schema()
    }
    def invoke(payload):
        args = Search.model_validate(payload)
        return handler(**args.model_dump())
    return spec, invoke

spec, invoke = register(find_titles)
print(spec["parameters"]["required"])
print(invoke({"phrase": "graph"}))
assert not invoke({"phrase": "graph", "limit": 3})["more"]
try:
    invoke({"phrase": "graph", "limit": 50})
except ValidationError:
    print("limit rejected")
try:
    register(lambda query, limit: [])
except TypeError:
    print("signature mismatch")
```

```text
['phrase']
{'items': [{'id': 't1', 'title': 'Graph search'}, {'id': 't2', 'title': 'Graph coloring'}], 'more': True}
limit rejected
signature mismatch
```

## Reading the result

The generated schema lists phrase as required. The input record supplies the default limit of two. The handler always receives both fields, so the signature check can bind them by name. The first response includes two of three matching titles and signals that more exist. A limit of fifty fails validation. Renaming phrase to query breaks registration even though the function still accepts two positional arguments.

The check establishes that keywords can be bound. It does not prove the handler obeys the description. Unit tests should confirm read-only behavior, result ordering, empty results and truncation. The demonstration scans and sorts the catalog on each call. A real search backend should apply authorization and ordering before limiting the results.

## Version the interface

Adding an optional field may be compatible with existing callers, while changing the interpretation of an identifier can silently alter results. Publish a distinct version for incompatible changes and test old recorded requests. Adapt the generated schema to the subset supported by the target provider before registration.

## Interview questions

### How detailed should a tool description be?

Include its purpose, important exclusions, input meanings and result shape. Compare selection errors on similar requests to decide which distinctions need clearer wording.

### Why keep search and save operations separate?

The two effects need different permissions and recovery rules. Distinct names make an accidental write easier to prevent and diagnose.

### Can schema generation replace integration tests?

It reduces structural drift. It cannot verify the handler's semantics, provider support or the quality of a model's tool choice.

## Revision

Name the operation precisely, derive its input contract from typed fields and verify the handler accepts them. Test the actual effects and preserve compatibility across versions.
