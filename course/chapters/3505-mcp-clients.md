{"id": "mcp-clients", "p": "ai", "g": "Agentic AI", "title": "Clients", "level": "Intermediate", "tags": ["Build a client that checks a capability before calling it", "MCP"], "prerequisites": "Async context managers, schema validation and discovery", "related": ["mcp-architecture", "mcp-hosts", "tool-schema"], "sources": {"MCP Python SDK · Building a client": "https://modelcontextprotocol.github.io/python-sdk/client/", "MCP · Versioning and compatibility": "https://modelcontextprotocol.io/specification/2026-07-28/basic/lifecycle", "MCP · Tools, July 2026": "https://modelcontextprotocol.io/specification/2026-07-28/server/tools"}, "date": "2027-01-01", "module": "MCP"}

## Build a client that checks a capability before calling it

A course plugin exposes a tool for finding a lesson by ID. A later release changes the parameter from an integer to a course-specific string. A client that starts sending old arguments immediately will fail halfway through a study request. A client that checks the current contract can identify the mismatch before attempting the lookup.

An MCP client manages the exchange with one server. It selects a supported protocol mode, requests the available capabilities and translates operations into protocol messages. The host supplies the trusted endpoint and decides what work the client may perform. The client can also validate results and turn protocol-specific errors into outcomes that the rest of the application understands.

## Traverse a collection completely

A server may return a page of tools and an opaque cursor for the next page. Do not assume that a missing name on the first page is unavailable. Keep requesting pages until the cursor ends or a defined scan limit is reached. Detect a repeated cursor and stop with an explicit discovery error rather than looping indefinitely.

Discovery is useful for compatibility, but a schema can change between a list call and execution. The server must still validate the actual request. An application should treat an incompatible tool update as a reason to review the mapping before using it again.

```dot
"Configured client" -> "List tools page"
"List tools page" -> "Next cursor"
"Next cursor" -> "List tools page"
"List tools page" -> "Inspect contract"
"Inspect contract" -> "Call or refuse"
"Call or refuse" -> "Close client"
```

## Worked example

Create two releases of the same local server. The first accepts an integer lesson number. The second accepts a string slug. Write a client for the integer contract and check that the second handler is never executed. The local server returns one page, but the traversal supports additional pages.

## Implementation

Install the required packages in a virtual environment with `python -m pip install mcp==2.4.1`.

Save as `mcp-clients.py` and run `python mcp-clients.py` with Python 3.11 or newer.

```python
# dependency mcp==2.4.1
# environment mcp
import asyncio
from mcp import Client
from mcp.server import MCPServer

old, changed = MCPServer("old"), MCPServer("changed")
calls = []

@old.tool(name="lesson")
def by_number(key: int) -> str:
    """Find a numbered lesson."""
    calls.append("number")
    return {7: "Trees"}[key]

@changed.tool(name="lesson")
def by_slug(key: str) -> str:
    """Find a lesson by its text identifier."""
    calls.append("slug")
    return key

async def discover(client):
    seen, found, cursor = set(), {}, None
    for _ in range(10):
        page = await client.list_tools(cursor=cursor)
        for item in page.tools:
            if item.name in found:
                raise ValueError("duplicate name")
            found[item.name] = item.input_schema
        cursor = page.next_cursor
        if cursor is None:
            return found
        if cursor in seen:
            raise ValueError("repeated cursor")
        seen.add(cursor)
    raise ValueError("discovery limit")

async def lookup(server):
    async with Client(server, read_timeout_seconds=5) as client:
        schema = (await discover(client)).get("lesson", {})
        field = schema.get("properties", {}).get("key", {})
        if field.get("type") != "integer" or schema.get("required") != ["key"]:
            return "Review changed contract"
        reply = await client.call_tool("lesson", {"key": 7})
        if reply.is_error:
            return "Lookup failed"
        return reply.content[0].text

async def main():
    print(await lookup(old))
    print(await lookup(changed))
    assert calls == ["number"]

asyncio.run(main())
```

```text
Trees
Review changed contract
```

## Reading the result

The first client obtains a tool definition with a required integer key and receives Trees. The changed definition is recognized as incompatible before dispatch. The call log contains only the original handler. The example deliberately supports one precise contract and expects a text result. A more general client would check the declared output schema and inspect all returned content blocks.

The discovery loop stores a mapping of names to input schemas and a set of visited cursors. Work scales with the total tools and pages visited. The ten-page cap prevents an unbounded scan but can reject a valid very large catalog. Expose that case separately from a confirmed missing operation.

## Manage lifetime and refresh

Reuse a configured client where appropriate and close it reliably when the host disconnects. Refresh tool definitions on relevant change notifications or under a documented cache policy. Keep caches scoped to the server and authorization context. A change in user access may change what information the host can show.

## Interview questions

### Why treat a cursor as opaque?

The server controls pagination. Inventing the next cursor from a page number can skip records or repeat work when its internal paging strategy changes.

### Does a listed tool guarantee a later call succeeds?

No. Permissions, input constraints and service availability can change after discovery. Validate the live result and handle a failed invocation.

### Can the client automatically convert the number seven into a slug?

Only if a trusted mapping exists. Guessing a slug from the number could select a different lesson or bypass an intended clarification.

## Revision

Own the client lifecycle, traverse discovery with bounds and verify the contract required by the application. Detect incompatible changes before dispatch and check live results afterward.
