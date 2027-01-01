{"id": "mcp-servers", "p": "ai", "g": "Agentic AI", "title": "Servers", "level": "Intermediate", "tags": ["Expose a small catalog through complementary server features", "MCP"], "prerequisites": "MCP clients, decorators and source adapters", "related": ["mcp-clients", "mcp-architecture", "tool-definitions"], "sources": {"MCP Python SDK · Servers and clients": "https://modelcontextprotocol.github.io/python-sdk/", "MCP · Build a server": "https://modelcontextprotocol.io/docs/develop/build-server", "MCP · Server features, July 2026": "https://modelcontextprotocol.io/specification/2026-07-28/server"}, "date": "2027-01-01", "module": "MCP"}

## Expose a small catalog through complementary server features

A course team wants three capabilities. A reader should be able to open the published syllabus, calculate how long a selected set of lessons takes and request a reusable explanation prompt. Putting every capability behind a single function that interprets arbitrary strings would hide the difference between reading information, computing a result and preparing model input.

An MCP server can expose resources, tools and prompts together. Each interface has its own discovery and use operations. A resource is addressed by URI, a tool is called with structured arguments and a prompt is obtained with template arguments. The server adapts existing application behavior to those interfaces. It does not need to implement the host's conversation UI.

## Put one source of truth behind every feature

The same catalog may supply the title in a resource, a duration in a tool and a topic in a prompt. Avoid keeping separate hardcoded copies of those facts in each handler. A shared domain object keeps changes consistent and allows tests to exercise the calculations without a transport.

Keep the data contract narrow. A list of lesson names does not need to contain learner profiles or unpublished drafts. Returning fewer fields reduces unnecessary coupling and makes it easier to review the data leaving the server. Apply the service's own access checks wherever private records are involved.

```dot
"Published catalog" -> "Syllabus resource"
"Published catalog" -> "Duration tool"
"Published catalog" -> "Review prompt"
"Syllabus resource" -> "MCP server"
"Duration tool" -> "MCP server"
"Review prompt" -> "MCP server"
"MCP server" -> "Host application"
```

## Worked example

Build one server with a shared catalog and all three feature types. Call each through a real in-process client. The duration calculation counts each selected lesson once, even if the host sends a duplicate. Retrieving the prompt should produce an instruction message without invoking a model.

## Implementation

Install the required packages in a virtual environment with `python -m pip install mcp==2.4.1`.

Save as `mcp-servers.py` and run `python mcp-servers.py` with Python 3.11 or newer.

```python
# dependency mcp==2.4.1
# environment mcp
import asyncio
from mcp import Client
from mcp.server import MCPServer

server = MCPServer("Revision")
catalog = {"queues": 12, "trees": 18}

@server.resource("study://guide/syllabus")
def syllabus() -> str:
    """Published lesson titles."""
    return ", ".join(sorted(catalog))

@server.tool()
def total(topics: list[str]) -> int:
    """Return minutes for unique selected public lessons."""
    if not 1 <= len(topics) <= 20 or any(t not in catalog for t in topics):
        raise ValueError("invalid selection")
    return sum(catalog[t] for t in set(topics))

@server.prompt()
def review(topic: str) -> str:
    """Request a short explanation of a published topic."""
    if topic not in catalog:
        raise ValueError("unknown topic")
    return f"Explain {topic} with one worked example."

async def main():
    async with Client(server) as client:
        page = await client.read_resource("study://guide/syllabus")
        result = await client.call_tool("total", {"topics": ["queues", "trees", "queues"]})
        prompt = await client.get_prompt("review", {"topic": "trees"})
        print(page.contents[0].text)
        print(result.structured_content["result"])
        print(prompt.messages[0].role, prompt.messages[0].content.text)
        assert result.structured_content["result"] == 30
        assert len((await client.list_tools()).tools) == 1

asyncio.run(main())
```

```text
queues, trees
30
user Explain trees with one worked example.
```

## Reading the result

The syllabus lists two subjects. The tool converts three supplied entries into two distinct names and adds twelve and eighteen minutes. The prompt creates a user-role message requesting an explanation of trees. Listing tools still returns only one operation because the resource and prompt belong to separate discovery collections.

The handlers are intentionally synchronous and small. A real service may need asynchronous database access, bounded execution and pagination. The exposed catalog here contains only public information. Sharing one server process across users requires trusted request context for any private lookup. A process-global variable identifying the current user would be unsafe under concurrency.

## Plan for interface evolution

A source can change independently of the interface. Keep stable identifiers for resources, document when totals include repeated lessons and test that generation templates remain understandable. Changing the meaning of total to include breaks would affect clients even if every field type stayed the same.

## Interview questions

### Why represent a syllabus as a resource?

It is an addressable document a client can fetch and cite. Computing a total depends on the caller's selected inputs and fits a tool contract.

### Who decides whether to submit a retrieved prompt to a model?

The host and user control how the returned messages are used. Retrieving a template does not execute an inference.

### What should be tested independently of the protocol?

Test domain calculations, normalization, scope and error cases. Then use a client to verify that discovery and the serialized results expose those behaviors correctly.

## Revision

Match the server feature to the actual task. Share the underlying catalog, keep contracts narrow and test each discovery and invocation path through a client.
