{"id": "mcp-fundamentals", "p": "ai", "g": "Agentic AI", "title": "Fundamentals", "level": "Beginner", "tags": ["Connect a study application to a discoverable capability", "MCP"], "prerequisites": "Python functions, JSON and asynchronous calls", "related": ["tool-calling", "agent-architecture"], "sources": {"MCP · Introduction": "https://modelcontextprotocol.io/docs/getting-started/intro", "MCP · July 2026 specification": "https://modelcontextprotocol.io/specification/2026-07-28", "MCP Python SDK · Servers and clients": "https://modelcontextprotocol.github.io/python-sdk/", "MCP · July 2026 changes": "https://modelcontextprotocol.io/specification/2026-07-28/changelog"}, "date": "2027-01-01", "module": "MCP"}

## Connect a study application to a discoverable capability

A student asks a desktop tutor how long the queues lesson takes. The lesson catalog already knows the answer. How can the tutor learn which operations that catalog supports and how to call them without hardcoding a separate message format for every provider?

The Model Context Protocol, or MCP, defines a shared interface between an application and services offering context or operations. A host is the application responsible for the user's experience and policy. A client in that host handles the protocol exchange with a server. The server publishes capabilities backed by code or data. A language model may help choose what to request, but a program can also use MCP directly.

## Understand the three server features

A tool is a callable operation with an argument contract. A resource is addressable information that a client can read by URI. A prompt is a reusable template that can produce messages from supplied arguments. For a study catalog, calculating the duration of a set of lessons suits a tool. A syllabus suits a resource. A request to review a chapter using a particular teaching style can be packaged as a prompt.

This module uses the official Python SDK 2.4.1 and the July 2026 protocol revision for its modern examples. That revision carries version and capability information on requests and supports server discovery. Earlier revisions used an initialization handshake. Check the negotiated or selected protocol version when comparing examples from different generations of the SDK.

```dot
"Study host" -> "MCP client"
"MCP client" -> "List tools"
"List tools" -> "Catalog server"
"Catalog server" -> "Name and input schema"
"Name and input schema" -> "Call duration"
"Call duration" -> "Checked result"
```

## Worked example

Build a catalog containing two durations. Use the SDK's in-memory connection so both endpoints run locally without a network listener. Ask for the tool list before invoking the tool. Inspect the required argument and the selected protocol revision, then verify that a structured integer result reaches the client.

## Implementation

Install the required packages in a virtual environment with `python -m pip install mcp==2.4.1`.

Save as `mcp-fundamentals.py` and run `python mcp-fundamentals.py` with Python 3.11 or newer.

```python
# dependency mcp==2.4.1
# environment mcp
import asyncio
from mcp import Client
from mcp.server import MCPServer

catalog = {"queues": 12, "trees": 18}
server = MCPServer("Study")

@server.tool()
def duration(topic: str) -> int:
    """Return the duration in minutes of a public lesson."""
    return catalog[topic]

async def main():
    async with Client(server) as client:
        print(client.protocol_version)
        tools = (await client.list_tools()).tools
        assert len(tools) == 1
        tool = tools[0]
        print(tool.name, tool.input_schema["required"])
        assert tool.input_schema["properties"]["topic"]["type"] == "string"
        for key in ["queues", "trees"]:
            response = await client.call_tool(tool.name, {"topic": key})
            assert not response.is_error
            minutes = response.structured_content["result"]
            assert minutes == catalog[key]
            print(key, minutes)

asyncio.run(main())
```

```text
2026-07-28
duration ['topic']
queues 12
trees 18
```

## Reading the result

The decorator registers the Python function with a name, description and schema derived from its signature. Listing tools returns the description of the capability without looking up a topic. Each subsequent call supplies one topic, executes the handler and returns a result. The scalar integer is wrapped under the result key by this SDK's generated structured output contract.

An in-memory connection tests registration, discovery, argument handling and result conversion. It leaves out process startup, HTTP behavior and remote authorization. This is a good first test because a missing tool or wrong parameter can be diagnosed without investigating a network connection.

## Decide what the host should trust

A listed capability is a description of what a server offers. The host decides whether the current task and user allow a call. The service checks access to its own records. Validate the returned type and units before using the value in a decision. A syntactically valid duration can still describe an outdated lesson.

## Interview questions

### Does MCP require a particular language model?

No. The client in this program selects an operation directly. A host can use a model, a user choice or ordinary application logic to decide when to call a tool.

### Why discover the interface if the example already knows the topic?

A topic is data. Discovery supplies the available operations and their contracts. It lets a host detect a missing or changed capability before sending arguments.

### Is an MCP server necessarily a hosted web service?

It can be a local program communicating over standard streams or a remote HTTP endpoint. The SDK also provides an in-process connection for tests and embedded use.

## Revision

Identify the host, client and server. Discover a capability, inspect its contract, invoke it under application policy and check the result against the actual task.
