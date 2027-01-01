{"id": "fw-langchain", "p": "ai", "g": "Agentic AI", "title": "LangChain", "level": "Intermediate", "tags": ["Run an actual LangChain agent with a local chat model", "Frameworks"], "prerequisites": "Chat messages, tool definitions and function calling", "related": ["tool-calling", "agent-loop", "pattern-react"], "sources": {"LangChain · Agents": "https://docs.langchain.com/oss/python/langchain/agents", "LangChain · Tools": "https://docs.langchain.com/oss/python/langchain/tools", "LangChain · Unit testing": "https://docs.langchain.com/oss/python/langchain/test/unit-testing"}, "date": "2027-01-01", "module": "Frameworks"}

## Run an actual LangChain agent with a local chat model

A learner wants to look up a lesson duration. A plain function can answer a fixed lookup directly. A conversational application also needs a way to represent the question, a proposed tool call, the tool result and the final assistant message. LangChain supplies conventions for these objects and an agent factory that connects the chat model to the tools.

In the Python version used here, `create_agent` builds a graph-backed runtime. A model node can return an assistant message containing tool calls. The runtime invokes registered tools and appends tool results. The next model call receives the updated messages. An assistant response without another requested tool can finish the ordinary loop.

## Isolate orchestration from model quality

A useful unit test controls what the model requests. Implement a small chat model with a fixed first decision and a second response derived from the actual tool result. This removes provider credentials and sampling variance while exercising message conversion, tool dispatch and call correlation in the installed library.

The local model needs a tool-binding method because the agent factory supplies the available definitions. A provider-backed model would translate the schemas into its native protocol. This fixture checks that the expected operation was bound and emits only that one operation. It does not interpret arbitrary instructions.

```dot
"User message" -> "LangChain agent"
"LangChain agent" -> "Local chat model"
"Local chat model" -> "AIMessage with call"
"AIMessage with call" -> "Duration tool"
"Duration tool" -> "ToolMessage"
"ToolMessage" -> "Local chat model"
"Local chat model" -> "Final answer"
```

## Worked example

Register a Python function using the tool decorator and give it a description through its docstring. The model requests a queue lesson duration, then reads the returned ToolMessage. Assert the sequence of message roles and the call ID. Change the catalog and verify that the same model produces a different answer.

## Implementation

Install the required packages in a virtual environment with `python -m pip install langchain==1.7.1 langchain-core==1.9.8`.

Save as `fw-langchain.py` and run `python fw-langchain.py` with Python 3.11 or newer.

```python
# dependency langchain==1.7.1 langchain-core==1.9.8
from langchain.agents import create_agent
from langchain.tools import tool
from langchain_core.language_models.chat_models import BaseChatModel
from langchain_core.messages import AIMessage, ToolMessage
from langchain_core.outputs import ChatGeneration, ChatResult

catalog = {"queues": 12}
calls = []

@tool
def lesson_minutes(topic: str) -> str:
    """Return the duration in minutes for one published lesson."""
    calls.append(topic)
    return str(catalog[topic])

class LocalTutor(BaseChatModel):
    @property
    def _llm_type(self):
        return "local-duration-test"

    def bind_tools(self, tools, **kwargs):
        assert len(tools) == 1
        return self

    def _generate(self, messages, stop=None, run_manager=None, **kwargs):
        last = messages[-1]
        if isinstance(last, ToolMessage):
            assert last.tool_call_id == "lookup-1"
            answer = AIMessage(content=f"Queues takes {last.content} minutes.")
        else:
            answer = AIMessage(content="", tool_calls=[{
                "name": "lesson_minutes", "id": "lookup-1",
                "args": {"topic": "queues"}, "type": "tool_call"
            }])
        return ChatResult(generations=[ChatGeneration(message=answer)])

agent = create_agent(model=LocalTutor(), tools=[lesson_minutes])

def ask():
    state = agent.invoke({"messages": [{"role": "user", "content": "How long is queues?"}]},
                         config={"recursion_limit": 8})
    messages = state["messages"]
    assert [m.type for m in messages] == ["human", "ai", "tool", "ai"]
    return messages[-1].content

print(ask())
catalog["queues"] = 18
print(ask())
assert calls == ["queues", "queues"]
```

```text
Queues takes 12 minutes.
Queues takes 18 minutes.
```

## Reading the result

The handler runs once per question. The first answer contains twelve minutes. The second contains eighteen because the model formats the actual tool result. The test would fail if the tool result were missing, if its identifier changed or if a duplicate request performed extra work.

The recursion limit bounds graph steps and is separate from a provider request deadline. The tool uses a local dictionary and assumes the named lesson exists. In a deployed agent, map missing records and transient errors to controlled observations, derive reader identity from the application and bound tool costs independently.

## Decide what this test proves

The LangChain process, message classes, tool conversion and agent execution are real. The model is a deterministic test implementation. A separate integration suite should measure tool choice with a supported provider, including unfamiliar questions, multiple tools and prompts requiring no lookup. Keep the library versions pinned when comparing traces across releases.

## Interview questions

### Why use a local model instead of mocking the entire agent?

A local model preserves the real tool dispatch and message-handling path. Replacing the whole agent would bypass the behavior the test aims to inspect.

### What is the purpose of the tool docstring?

It gives callers a description of when to use the function. Parameter annotations help construct the argument schema. Neither supplies authorization for private data.

### How would you preserve a conversation across invocations?

Supply an appropriate checkpointer and a stable, authorized thread identifier or explicitly pass the desired history. Each invocation in this example starts with one fresh message.

## Revision

Use real framework objects with a controlled model for deterministic integration tests. Inspect the message sequence, call identity and observed result before evaluating live model behavior.
