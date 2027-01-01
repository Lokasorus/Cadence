{"id": "llm-function", "p": "ai", "g": "Generative AI", "title": "Function calling", "level": "Intermediate", "tags": ["Connect a model request to a read-only application function", "LLMs"], "prerequisites": "Structured records, message roles and Python functions", "related": ["llm-structured", "llm-window"], "sources": {"OpenAI API · Function calling": "https://platform.openai.com/docs/guides/function-calling", "Hugging Face · Tool use": "https://huggingface.co/docs/transformers/en/chat_extras", "Understanding JSON Schema · Object": "https://json-schema.org/understanding-json-schema/reference/object"}, "date": "2027-01-01", "module": "LLMs"}

## Connect a model request to a read-only application function

A learner asks which rooms are free after lunch. Yesterday's training data cannot establish today's room availability. The application can expose a narrowly defined lookup to the model. The model proposes a function name and arguments. Application code decides whether those arguments are valid, whether the operation is allowed and how to supply a result.

## Track a call across turns

A tool definition advertises a name, a purpose and an argument schema. The model can respond with a request for that tool. A call identifier links the result to its request. The application validates the complete request before invoking a registered implementation. It returns a structured result with that identifier in the conversation format the model expects. A subsequent model step can use the result to answer the user.

A successful model response means only that a proposal arrived. The local function can still fail. Distinguish unknown tools, incomplete arguments, unsupported times, unavailable data and valid empty results. A model should not report that a room is free merely because the lookup timed out.

## Scope the capability

A read-only room query needs a time slot. The authenticated campus is application context and should be bound by the host. Letting the model select an arbitrary tenant would make the schema responsible for a decision it cannot make. Never resolve free-form function names against the entire application namespace. Register only the intended actions and validate each operation under the current user's permissions.

```dot
"Learner question" -> "Proposed lookup"
"Proposed lookup" -> "Validate and authorize"
"Validate and authorize" -> "Local room directory"
"Local room directory" -> "Result and call ID"
"Result and call ID" -> "Grounded answer"
```

## Worked example

Supply a fixed tool-call message so the program needs no hosted model. The schema lists exactly two permitted slots. Bind the campus in the host and return a sorted list. An empty list is a valid answer. The example includes a deterministic response formatter to show precisely which facts are supported by the returned data.

## Implementation

Save as `llm-function.py` and run `python llm-function.py` with Python 3.11 or newer.

```python
import json

directory = {"north": {"13:00": ["Oak", "Elm"], "14:00": []}}
schema = {"type": "object", "properties": {
    "slot": {"type": "string", "enum": ["13:00", "14:00"]}},
    "required": ["slot"], "additionalProperties": False}

def dispatch(call, campus):
    if campus not in directory:
        raise PermissionError("campus unavailable")
    if call["name"] != "free_rooms":
        raise ValueError("unknown function")
    args = call["arguments"]
    if type(args) is not dict or set(args) != {"slot"}:
        raise ValueError("expected slot only")
    slot = args["slot"]
    if slot not in schema["properties"]["slot"]["enum"]:
        raise ValueError("unknown slot")
    rooms = sorted(directory[campus][slot])
    return {"call_id": call["id"], "slot": slot, "rooms": rooms}

def render(call, result):
    if result["call_id"] != call["id"]:
        raise ValueError("unmatched call")
    return result["slot"] + " " + (", ".join(result["rooms"]) or "none free")

call = json.loads('{"id":"a1","name":"free_rooms","arguments":{"slot":"13:00"}}')
reply = dispatch(call, "north")
print(render(call, reply))
next_call = dict(call, id="a2", arguments={"slot": "14:00"})
print(render(next_call, dispatch(next_call, "north")))
assert reply["rooms"] == ["Elm", "Oak"]
try:
    dispatch(dict(call, arguments={"slot": "13:00", "campus": "east"}), "north")
except ValueError as exc:
    print(exc)
else:
    raise AssertionError("unexpected argument accepted")
```

```text
13:00 Elm, Oak
14:00 none free
expected slot only
```

## Reading the result

The first call returns two names in a stable order. The second returns an empty list and produces a different message from an error. Adding a campus argument fails at the field check. The sample assumes a parsed envelope with a unique call ID and an authenticated host context. A real adapter must validate that envelope as well as the function-specific arguments.

Some interfaces deliver arguments as partial text in a stream. Accumulate complete messages by call ID before parsing, bound the size and reject malformed output. Serialize responses using the API's expected tool-result role. Treat returned text as data. Limit rounds and elapsed time so repeated requests cannot consume the entire session.

## Moving to actions

Checking a room does not reserve it. A booking operation would need a separate permission, an explicit confirmation policy, a fresh availability check and duplicate protection. Keep a read-only tool simple enough that the caller can explain its scope.

## Interview questions

### How does function calling differ from requesting JSON?

JSON describes a representation. A tool protocol adds advertised capabilities, a request identifier, host execution and a result that can inform another model turn.

### Why keep the call ID if there is only one function?

The same function can be requested for several slots. Its name alone does not identify which result belongs to which request. IDs also support tracing failures.

### Should the model choose access scope?

The application already knows the authenticated identity and permissions. Bind that context in trusted code and reject any argument that attempts to redefine it.

## Revision

Advertise a narrow contract, validate a complete call, execute under host authority and correlate the returned data before answering.
