{"id": "fw-openai-agents", "p": "ai", "g": "Agentic AI", "title": "OpenAI Agents SDK", "level": "Advanced", "tags": ["Exercise the OpenAI Agents SDK runner without a network call", "Frameworks"], "prerequisites": "Tool calls, typed responses and decision loops", "related": ["agent-loop", "tool-calling", "fw-langchain"], "sources": {"OpenAI Agents SDK · Agents": "https://openai.github.io/openai-agents-python/agents/", "OpenAI Agents SDK · Runner": "https://openai.github.io/openai-agents-python/ref/run/", "OpenAI Agents SDK · Model interface": "https://openai.github.io/openai-agents-python/ref/models/interface/", "OpenAI Agents SDK · Tools": "https://openai.github.io/openai-agents-python/tools/"}, "date": "2027-01-01", "module": "Frameworks"}

## Exercise the OpenAI Agents SDK runner without a network call

A study assistant must consult a catalog before quoting a duration. An end-to-end integration test should verify that the real runner recognizes a function request, invokes the registered tool, passes its output back to the model and returns the final answer. A live provider introduces unnecessary variability when testing these mechanics.

The OpenAI Agents SDK represents an agent with instructions, a model and optional tools. A runner coordinates turns. A model response can include a function call, which requires further execution, or an ordinary final message. The SDK tracks intermediate items so a caller can inspect which operations contributed to the result.

## Supply a controlled model implementation

The SDK's Model interface lets the application substitute a deterministic implementation. Build a nonstreaming fixture that returns an actual function-call item on its first invocation. On the next invocation inspect the function output item and construct a final message from its value. This exercises the runner's behavior while keeping decisions reproducible.

Use a call ID to associate the result with the correct request. The function name comes from the registered Python tool. The application still owns validation, scope and access checks inside the handler. For this fixture the catalog is a local dictionary of public lesson names.

```dot
"Runner input" -> "Local model"
"Local model" -> "Function call item"
"Function call item" -> "SDK tool invocation"
"SDK tool invocation" -> "Function output"
"Function output" -> "Local model"
"Local model" -> "Final output"
```

## Worked example

Install the exact tested SDK in a separate virtual environment. Disable tracing for this local run. The model should be invoked twice while the Python tool runs once. A missing function output on the second turn should fail the test immediately. No API key or external service is required.

## Implementation

Install the required packages in a virtual environment with `python -m pip install openai-agents==0.30.0 openai==3.77.0`.

Save as `fw-openai-agents.py` and run `python fw-openai-agents.py` with Python 3.11 or newer.

```python
# dependency openai-agents==0.30.0 openai==3.77.0
# environment agents
import json
from agents import Agent, Model, ModelResponse, RunConfig, Runner, Usage, function_tool
from openai.types.responses import ResponseFunctionToolCall, ResponseOutputMessage, ResponseOutputText

calls = []

@function_tool
def duration(topic: str) -> int:
    """Return the catalog duration in minutes."""
    calls.append(topic)
    return {"trees": 18}[topic]

class Fixture(Model):
    def __init__(self):
        self.turns = 0

    async def get_response(self, *args, **kwargs):
        self.turns += 1
        if self.turns == 1:
            item = ResponseFunctionToolCall(
                type="function_call", name="duration", call_id="duration-1",
                arguments=json.dumps({"topic": "trees"}))
        else:
            items = kwargs["input"] if "input" in kwargs else args[1]
            outputs = [i for i in items if isinstance(i, dict)
                       and i.get("type") == "function_call_output"]
            assert len(outputs) == 1 and outputs[0]["call_id"] == "duration-1"
            minutes = int(outputs[0]["output"])
            part = ResponseOutputText(type="output_text", annotations=[],
                                      text=f"Trees takes {minutes} minutes.")
            item = ResponseOutputMessage(type="message", id="msg1", role="assistant",
                                         status="completed", content=[part])
        return ModelResponse(output=[item], usage=Usage(), response_id=None)

    async def stream_response(self, *args, **kwargs):
        raise RuntimeError("This fixture supports nonstreaming tests only")
        yield

model = Fixture()
agent = Agent(name="Tutor", instructions="Check the catalog before answering.",
              model=model, tools=[duration])
result = Runner.run_sync(agent, "How long is trees?", max_turns=3,
                         run_config=RunConfig(tracing_disabled=True))
print(result.final_output)
print([item.type for item in result.new_items])
assert calls == ["trees"] and model.turns == 2
assert result.final_output == "Trees takes 18 minutes."
```

```text
Trees takes 18 minutes.
['tool_call_item', 'tool_call_output_item', 'message_output_item']
```

## Reading the result

The first model response contains a function request. The runner executes the decorated Python tool and includes the result in its next input. The fixture checks both the result count and the call ID. Its final text is computed from the observed duration. The new items show the function invocation, its output and the final message.

The local implementation deliberately rejects streaming. The synchronous entry point is intended for an ordinary Python script. In an application already running an event loop, use the asynchronous runner and await it. The test supplies no provider token usage and cannot be used to estimate inference cost.

## Test the next boundary

A live model evaluation should include requests that do not need tools, ambiguous topics and multiple possible operations. Measure tool choice and argument correctness separately from the formatting of the final answer. Set timeouts for the actual handler and enforce user permissions independently of the agent instructions. Keep a fresh fixture instance per run because its response sequence is stateful.

## Interview questions

### Why return a function-call item instead of calling the Python function directly?

The integration test needs the SDK to perform the dispatch and return a correlated result. Calling the function directly bypasses those steps.

### Does max_turns bound the duration of a tool?

It limits iterations of the runner. One slow operation can still take too long, so the handler needs a separate deadline.

### What is missing from this evaluation?

The fixture always selects the intended tool. It establishes runner integration, while a separate test set must measure real model selection, reliability and response quality.

## Revision

Use the real agent, function tool and runner with a controlled model boundary. Inspect call IDs and intermediate items, and keep provider quality evaluation separate.
