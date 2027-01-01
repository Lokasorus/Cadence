{"id": "tool-calling", "p": "ai", "g": "Agentic AI", "title": "Function calling", "level": "Intermediate", "tags": ["Follow a function request from prediction to evidence", "Tools"], "prerequisites": "JSON messages, function arguments and execution loops", "related": ["llm-function", "agent-loop", "agent-observation"], "sources": {"OpenAI · Function calling": "https://platform.openai.com/docs/guides/function-calling", "OpenAI Agents SDK · Tools": "https://openai.github.io/openai-agents-python/tools/", "Schick et al. · Toolformer": "https://arxiv.org/abs/2302.04761"}, "date": "2027-01-01", "module": "Tools"}

## Follow a function request from prediction to evidence

A language model receives the question “How long is the queues lesson?” The answer changes when an editor revises the lesson. A function can read the current catalog. Function calling lets a model request that operation in a form an application can inspect and execute.

The application supplies a description of the available operation and its input fields. The model may produce a structured request with an operation name, arguments and a call identifier. The runtime checks that request, invokes a registered handler and supplies the result as a new item associated with the same call. A later response can then describe the result to the learner.

## Keep the conversation and the operation distinct

One user message can lead to several calls, and a tool may be invoked twice with different parameters. A conversation ID groups the exchange. A call ID pairs one requested operation with one result. Neither establishes that a write is safe to retry. Logical write identities need a separate policy that survives multiple attempts.

Providers represent the same exchange differently. Some APIs deliver arguments as a JSON string that must be decoded. Others expose already parsed objects. Normalize the representation once at the adapter boundary. Below, the wire format is a small local convention designed to make every step visible.

```dot
"Question and tool list" -> "Model request"
"Model request" -> "Decode and validate"
"Decode and validate" -> "Read catalog"
"Read catalog" -> "Result with call ID"
"Result with call ID" -> "Grounded response"
```

## Worked example

Replay a model turn requesting the duration of the queues lesson. The catalog stores seconds. The tool returns a number and a unit. The final renderer converts to minutes and seconds, including a remainder. A second run requests a missing lesson, and a third receives a reply for a different call.

## Implementation

Save as `tool-calling.py` and run `python tool-calling.py` with Python 3.11 or newer.

```python
import json
from dataclasses import dataclass, replace

@dataclass(frozen=True)
class Call:
    id: str
    name: str
    arguments: str

def duration(topic):
    seconds = {"queues": 455, "trees": 600}.get(topic)
    if seconds is None:
        return {"status": "missing"}
    return {"status": "ok", "seconds": seconds}

def dispatch(call):
    if call.name != "duration" or not call.id:
        raise ValueError("unsupported call")
    args = json.loads(call.arguments)
    if not isinstance(args, dict) or set(args) != {"topic"}:
        raise ValueError("one topic required")
    topic = args["topic"]
    if not isinstance(topic, str) or not 1 <= len(topic.strip()) <= 40:
        raise ValueError("invalid topic")
    return {"call_id": call.id, "result": duration(topic.lower().strip())}

def finish(call, reply):
    if reply["call_id"] != call.id:
        raise ValueError("wrong result")
    data = reply["result"]
    if data["status"] != "ok":
        return "No recorded duration"
    minutes, seconds = divmod(data["seconds"], 60)
    return f"{minutes} min {seconds} s"

call = Call("c1", "duration", '{"topic":"Queues"}')
reply = dispatch(call)
print(reply)
print(finish(call, reply))
missing = replace(call, id="c2", arguments='{"topic":"lists"}')
print(finish(missing, dispatch(missing)))
try:
    finish(missing, reply)
except ValueError as reason:
    print(reason)
assert finish(call, reply) == "7 min 35 s"
```

```text
{'call_id': 'c1', 'result': {'status': 'ok', 'seconds': 455}}
7 min 35 s
No recorded duration
wrong result
```

## Reading the result

The request contains no duration. The application obtains 455 seconds from the catalog and attaches the originating ID. Dividing by 60 produces seven whole minutes and 35 seconds. A missing topic yields a distinct result. When the previous reply is paired with the new request, the renderer rejects it before looking at the numeric value.

This program uses a recorded-style input and a deterministic final renderer. A live integration would supply the result using the provider's designated tool-result format and process the next model response. Preserve any additional conversation items the provider requires. Bound the number of model turns and tool calls independently.

## Diagnose failures by stage

Count failures in argument decoding, contract validation, handler execution and final evidence use separately. A wrong duration after a correct lookup points to a different component than a request for the wrong lesson. Keep the raw transcript out of routine metrics. Stable operation names and coarse outcomes usually provide enough information to spot regressions.

## Interview questions

### Can a model execute a Python function by mentioning its name?

A host must explicitly map the request to executable code or use a managed tool service. Text alone has no connection to a local function.

### Why include units in the result contract?

A plausible number can be misinterpreted by a factor of sixty. A field such as seconds makes the conversion unambiguous and easy to test.

### When can the application skip another model call?

A deterministic display is sufficient when the requested answer follows directly from a validated result. More complex synthesis may benefit from another model turn.

## Revision

Decode the proposal, validate its shape, execute a registered operation and return evidence under the correct call ID. Verify that the final response uses the observed value.
