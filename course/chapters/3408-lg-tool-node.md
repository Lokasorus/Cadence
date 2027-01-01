{"id": "lg-tool-node", "p": "ai", "g": "Agentic AI", "title": "Tool nodes", "level": "Advanced", "tags": ["Execute tool calls inside a LangGraph message workflow", "LangGraph"], "prerequisites": "Tool calls, message roles and graph routing", "related": ["tool-calling", "lg-conditional", "fw-langchain"], "sources": {"LangGraph · ToolNode": "https://reference.langchain.com/python/langgraph.prebuilt/tool_node/ToolNode", "LangChain · Tools": "https://docs.langchain.com/oss/python/langchain/tools", "LangGraph · Graph API": "https://docs.langchain.com/oss/python/langgraph/graph-api"}, "date": "2027-01-01", "module": "LangGraph"}

## Execute tool calls inside a LangGraph message workflow

A conversational model can request a catalog lookup in an assistant message. A graph needs to recognize that request, run a registered function and pass the matching result back into the conversation. LangGraph's ToolNode packages the execution step, while a conditional edge can determine whether a tool call is present.

A messages-based graph uses a state key that carries chat messages. An AIMessage can include one or more tool call objects. Each contains a name, arguments and an identifier. ToolNode dispatches the request through a matching tool definition and returns a ToolMessage tied to the call ID. The next decision can then use the observed value.

## Keep orchestration testable

A local decision function can emit an AIMessage directly. It is useful for testing the tool path without a live model. The function below requests a lookup only for a known lesson question. A different question produces a direct answer. After a tool result, it formats a response and stops requesting calls.

Use a messages reducer that retains the prior conversation while adding the new message. Replacing the entire message list with one result could lose the original request. A maximum graph step count is still helpful if a decision function accidentally emits a new tool request after every result.

```dot
"HumanMessage" -> "Decision node"
"Decision node" -> "Inspect tool calls"
"Inspect tool calls" -> "ToolNode"
"ToolNode" -> "ToolMessage"
"ToolMessage" -> "Decision node"
"Inspect tool calls" -> "END"
```

## Worked example

Register a duration function and use the prebuilt tools_condition router. Keep the node name tools so the route label matches the registered destination. Run one question that needs the catalog and one greeting that needs no operation. Assert the linked tool result and total call count.

## Implementation

Install the required packages in a virtual environment with `python -m pip install langgraph==1.3.6 langchain-core==1.9.8`.

Save as `lg-tool-node.py` and run `python lg-tool-node.py` with Python 3.11 or newer.

```python
# dependency langgraph==1.3.6 langchain-core==1.9.8
from langchain_core.messages import AIMessage, HumanMessage, ToolMessage
from langchain_core.tools import tool
from langgraph.graph import START, MessagesState, StateGraph
from langgraph.prebuilt import ToolNode, tools_condition

calls = []

@tool
def lookup(topic: str) -> str:
    """Return a duration in minutes for a public lesson."""
    calls.append(topic)
    return {"trees": "18"}[topic]

def respond(state: MessagesState):
    last = state["messages"][-1]
    if isinstance(last, ToolMessage):
        answer = AIMessage(content=f"Duration: {last.content} minutes")
    elif last.content == "Trees duration?":
        answer = AIMessage(content="", tool_calls=[{
            "id": "c7", "name": "lookup", "args": {"topic": "trees"},
            "type": "tool_call"
        }])
    else:
        answer = AIMessage(content="Ask for a lesson duration")
    return {"messages": [answer]}

graph = StateGraph(MessagesState)
graph.add_node("respond", respond)
graph.add_node("tools", ToolNode([lookup]))
graph.add_edge(START, "respond")
graph.add_conditional_edges("respond", tools_condition)
graph.add_edge("tools", "respond")
app = graph.compile()

def run(text):
    return app.invoke({"messages": [HumanMessage(content=text)]},
                      config={"recursion_limit": 10})["messages"]

messages = run("Trees duration?")
print([m.type for m in messages])
print(messages[-1].content)
assert messages[2].tool_call_id == "c7"
print([m.type for m in run("Hello")])
assert calls == ["trees"]
```

```text
['human', 'ai', 'tool', 'ai']
Duration: 18 minutes
['human', 'ai']
```

## Reading the result

The catalog question produces a human message, a tool-requesting assistant message, a tool result and a final assistant message. The second assistant message contains no tool calls, so the conditional router ends the run. The greeting follows the shorter two-message path. The call log proves that the greeting caused no catalog read.

The tool result is a string containing a number. A richer contract should represent missing data and failures explicitly before constructing the final sentence. A model can propose several calls at once. Match results by ID, check per-operation permissions and ensure the next node processes the full result set. The single-call fixture deliberately assumes one outstanding request.

## Decide where policies belong

ToolNode handles dispatch and message integration. The host still decides which tools to register, what trusted context to supply and whether an operation requires review. A private catalog must enforce resource access inside its service boundary. Do not infer authority from the presence of a syntactically correct tool call.

## Interview questions

### Why is there an edge from tools back to respond?

The tool returns evidence. The decision component must interpret it, request further information if necessary or produce the final response.

### How does the graph know when to stop?

The conditional router checks the latest assistant message for tool calls. An ordinary final message routes to the end marker.

### What changes when a live model replaces respond?

Bind the registered tools to the model, preserve the message history and inspect actual selection and argument accuracy. The tool execution and routing tests remain useful.

## Revision

Route assistant tool calls through ToolNode, preserve correlated messages and stop when the latest response has no pending calls. Test both tool and direct-answer paths.
