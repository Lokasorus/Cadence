{"id": "mcp-motivation", "p": "ai", "g": "Agentic AI", "title": "Motivation", "level": "Beginner", "tags": ["Reuse one client across independently implemented catalogs", "MCP"], "prerequisites": "Client-server design, adapters and tool contracts", "related": ["mcp-fundamentals", "tool-definitions"], "sources": {"MCP · Introduction": "https://modelcontextprotocol.io/docs/getting-started/intro", "MCP · Architecture": "https://modelcontextprotocol.io/docs/learn/architecture", "MCP Python SDK · Servers and clients": "https://modelcontextprotocol.github.io/python-sdk/", "MCP · Tools, July 2026": "https://modelcontextprotocol.io/specification/2026-07-28/server/tools"}, "date": "2027-01-01", "module": "MCP"}

## Reuse one client across independently implemented catalogs

A mobile companion, a desktop reader and a course editor all need study information. The campus catalog exposes durations in seconds. An offline notebook stores pages and reading rates. A third source maintains already rounded minutes. Without a shared integration boundary each application could end up maintaining separate request handling for every source.

A shared protocol moves transport and capability discovery into reusable components. Each source still needs an adapter that understands its data. Each application still needs a policy for what to request and how to display the answer. The benefit comes from making those responsibilities independent enough that a provider change can be contained in one place.

## Count integrations carefully

With H hosts and S services, a separate connector for every pair could require H times S implementations. If all parties genuinely share a protocol and compatible domain contracts, H client integrations plus S server integrations can cover those paths. Three hosts and four services give twelve potential pairs and seven protocol-facing integrations under that simplified assumption.

This count measures interfaces. Total engineering effort depends on more than that count. A host may need server-specific permissions, different semantic interpretations or custom review screens. Two tools named duration can disagree about whether they include setup time. Protocol compatibility makes values exchangeable. Domain agreement makes them comparable.

```dot
"Campus seconds" -> "Campus adapter"
"Notebook pages" -> "Notebook adapter"
"Campus adapter" -> "Common duration tool"
"Notebook adapter" -> "Common duration tool"
"Common duration tool" -> "Shared client"
"Shared client" -> "One display rule"
```

## Worked example

Expose the same tool name and topic argument from two in-memory servers. The campus source reports 721 seconds. The notebook contains 37 pages at three pages per minute. Convert both to whole minutes using upward rounding in the server adapters. The shared client checks each tool's argument shape and reads the normalized value.

## Implementation

Install the required packages in a virtual environment with `python -m pip install mcp==2.4.1`.

Save as `mcp-motivation.py` and run `python mcp-motivation.py` with Python 3.11 or newer.

```python
# dependency mcp==2.4.1
# environment mcp
import asyncio
from mcp import Client
from mcp.server import MCPServer

def campus(topic):
    seconds = {"graphs": 721}[topic]
    return (seconds + 59) // 60

def notebook(topic):
    pages, rate = {"graphs": (37, 3)}[topic]
    return (pages + rate - 1) // rate

def expose(name, adapter):
    server = MCPServer(name)

    @server.tool()
    def duration_minutes(topic: str) -> int:
        """Return the estimated reading minutes, rounded up without setup."""
        return adapter(topic)

    return server

async def read_minutes(server, topic):
    async with Client(server) as client:
        tools = {t.name: t for t in (await client.list_tools()).tools}
        spec = tools["duration_minutes"]
        if spec.input_schema.get("required") != ["topic"]:
            raise ValueError("incompatible input")
        result = await client.call_tool(spec.name, {"topic": topic})
        if result.is_error:
            raise ValueError("lookup failed")
        value = result.structured_content["result"]
        if type(value) is not int or value < 1:
            raise ValueError("invalid minutes")
        return value

async def main():
    for label, adapter in [("campus", campus), ("notebook", notebook)]:
        estimate = await read_minutes(expose(label, adapter), "graphs")
        print(label, estimate, "minutes")
        assert estimate == 13

asyncio.run(main())
```

```text
campus 13 minutes
notebook 13 minutes
```

## Reading the result

The campus source has twelve full minutes and one second left. The notebook has twelve full groups of three pages and one page left. Both round to thirteen minutes. Nothing in the client needs to know which calculation the source used. The agreement is deliberately constructed for the test. A real reading estimate can disagree with the duration of a recorded lecture.

The adapters do the normalization once per source. Adding another client that follows this contract does not require another implementation of the rounding formulas. The test checks the required field and result type, but it cannot prove that a new server uses the correct unit. Keep contract tests with boundary values such as sixty and sixty-one seconds.

## Decide when the protocol earns its cost

In a single self-contained application, an ordinary function may already provide an adequate boundary. A protocol becomes more valuable when clients and providers have independent release cycles, different programming languages or multiple deployment environments. Include discovery overhead, authentication and compatibility testing in the design decision.

## Interview questions

### Why does a common schema leave some ambiguity?

The integer thirteen does not explain whether it means seconds, minutes or pages. Names, documented units and known-input tests establish the shared meaning.

### What happens when a provider changes its storage format?

Update the adapter and rerun its contract tests. If the external meaning is unchanged, clients can continue using the existing interface.

### Can discovery remove the need for integration tests?

Discovery describes the live interface. Tests still need to exercise permissions, failure handling and semantic agreement across clients and servers.

## Revision

Share protocol handling across hosts and normalize domain semantics at the source. Measure actual reuse and keep compatibility tests for the meanings that a schema cannot express.
