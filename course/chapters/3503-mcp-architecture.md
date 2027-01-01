{"id": "mcp-architecture", "p": "ai", "g": "Agentic AI", "title": "Architecture", "level": "Intermediate", "tags": ["Keep server identity attached to each discovered operation", "MCP"], "prerequisites": "MCP discovery, names and application boundaries", "related": ["mcp-fundamentals", "mcp-motivation", "tool-selection"], "sources": {"MCP · Architecture": "https://modelcontextprotocol.io/docs/learn/architecture", "MCP · Client concepts": "https://modelcontextprotocol.io/docs/learn/client-concepts", "MCP · Versioning and compatibility": "https://modelcontextprotocol.io/specification/2026-07-28/basic/lifecycle", "MCP Python SDK · Building a client": "https://modelcontextprotocol.github.io/python-sdk/client/"}, "date": "2027-01-01", "module": "MCP"}

## Keep server identity attached to each discovered operation

A study assistant connects to a public catalog and a private notebook. Both servers publish a tool named search. A dictionary keyed only by tool name lets the last server overwrite the first. The host could then search private notes when the learner intended to search the public catalog.

The host manages the connections and presents capabilities to the rest of the application. Each client communicates with a particular server. A server's tool name is meaningful within that server's catalog. The host needs a separate way to identify which configured server owns the tool. A pair containing a trusted local alias and the remote operation name provides that distinction.

## Follow the protocol boundary

MCP uses JSON-RPC messages for requests, responses and notifications. The data layer defines operations such as tools/list and tools/call. A transport carries the messages, for example over standard streams or Streamable HTTP. A transport can change while the application still performs the same logical lookup.

The July 2026 specification uses per-request protocol metadata. A long-lived client object can retain local configuration and transport resources even when the protocol treats operations as stateless. The client object is not evidence that the server remembers earlier business requests. Use explicit resource or operation identifiers when cross-call state is needed.

```dot
"Study host" -> "Public client"
"Study host" -> "Private client"
"Public client" -> "Catalog search"
"Private client" -> "Notes search"
"Catalog search" -> "Source-tagged results"
"Notes search" -> "Source-tagged results"
```

## Worked example

Create two in-memory servers with the same tool name. Each returns a different answer to the same query. Register the clients under local aliases, list the available pairs and dispatch two calls by their full identities. The execution log verifies which server was actually reached.

## Implementation

Install the required packages in a virtual environment with `python -m pip install mcp==2.4.1`.

Save as `mcp-architecture.py` and run `python mcp-architecture.py` with Python 3.11 or newer.

```python
# dependency mcp==2.4.1
# environment mcp
import asyncio
from contextlib import AsyncExitStack
from mcp import Client
from mcp.server import MCPServer

calls = []

def make(source, rows):
    server = MCPServer(source)
    @server.tool()
    def search(topic: str) -> str:
        """Find one exact topic in this collection."""
        calls.append((source, topic))
        return rows.get(topic, "absent")
    return server

async def main():
    endpoints = {"catalog": make("public", {"trees": "Lesson 7"}),
                 "notes": make("personal", {"trees": "Review recursion"})}
    registered = {}
    async with AsyncExitStack() as stack:
        for alias, server in endpoints.items():
            client = await stack.enter_async_context(Client(server))
            for spec in (await client.list_tools()).tools:
                pair = (alias, spec.name)
                if pair in registered:
                    raise ValueError("duplicate operation")
                registered[pair] = client
        print(sorted(registered))
        for alias in ["catalog", "notes"]:
            key = (alias, "search")
            reply = await registered[key].call_tool(key[1], {"topic": "trees"})
            assert not reply.is_error
            print(alias, reply.content[0].text)
    assert calls == [("public", "trees"), ("personal", "trees")]

asyncio.run(main())
```

```text
[('catalog', 'search'), ('notes', 'search')]
catalog Lesson 7
notes Review recursion
```

## Reading the result

The registry has two entries even though both remote operations are named search. The public client returns a lesson identifier and the notebook client returns a personal reminder. The host's chosen alias stays attached to the result. The exit stack releases both client contexts in reverse order, including when a later setup or invocation fails.

This fixture has one page of tools per server. A real registry should consume all discovery pages, replace stale catalogs atomically and decide how to handle a temporarily missing server. Maintain trusted connection identities separately from names and descriptions supplied by the server itself.

## Scale the registry

Building the registry takes work proportional to the number of listed tools. Dispatch by a complete pair takes expected constant dictionary time. A large host can expose only the operations relevant to a particular task, reducing context size and the risk of accidental selection. Apply the same authorization policy again before dispatch.

## Interview questions

### Why avoid the advertised server name as the only identity?

Two servers may report the same name or change it on upgrade. The host should associate each client with a trusted configuration or verified endpoint.

### Does a persistent connection imply persistent application state?

No. Transport lifetime and application data lifetime are separate. A service can require explicit handles or resource IDs on every request.

### How do you test accidental routing to the wrong server?

Use identical operation names and queries with deliberately distinct results. Check the response source and the underlying call logs, including access-denied cases.

## Revision

Route using a trusted server identity plus a remote name. Separate application policy from message delivery, retain result provenance and manage every client lifecycle.
