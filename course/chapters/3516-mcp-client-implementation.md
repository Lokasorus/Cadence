{"id": "mcp-client-implementation", "p": "ai", "g": "Agentic AI", "title": "Client implementation", "level": "Advanced", "tags": ["Turn tool pages into a verified client result", "MCP"], "prerequisites": "Async context managers and paginated reads", "related": ["mcp-implementation", "mcp-clients", "tool-errors"], "sources": {"MCP Python SDK · Building a client": "https://modelcontextprotocol.github.io/python-sdk/client/", "MCP · Tools, July 2026": "https://modelcontextprotocol.io/specification/2026-07-28/server/tools", "MCP · Python SDK 2.4.1": "https://pypi.org/project/mcp/2.4.1/"}, "date": "2027-01-01", "module": "MCP"}

## Turn tool pages into a verified client result

A reading app wants to import a complete list of available modules. A partial import can accidentally remove existing bookmarks if the app treats a missing module as deleted. The client therefore needs a completion condition before publishing anything to local storage.

Treat discovery, invocation and interpretation as separate stages. Discovery checks that the expected tool is advertised. An invocation can fail at the transport or protocol level, or it can complete with an application error. Even a successful application result can violate a local invariant such as strictly increasing IDs. Only a validated page may change the accumulated result.

## Bound the work independently of the server

A continuation token often has opaque semantics. For this particular contract it is the last returned positive ID, so the client can verify both ordering and progress. A generic cursor client should instead track previously observed tokens without trying to decode them. A finite page allowance covers servers that always produce fresh tokens.

Enforce an overall deadline as well as a page count. A limit on pages alone leaves a single stalled read free to occupy the whole import window. Buffer validated records privately and publish once, using a transaction if other readers share storage.

```dot
"discover IDs tool" -> "request page"
"request page" -> "validate rows"
"validate rows" -> "discard import" [label="bad"]
"validate rows" -> "request page" [label="advance"]
"validate rows" -> "publish once" [label="end"]
```

## Worked example

A local MCP server supplies two pages of module IDs. The importer checks the schema strictly, tests whether the first ID exceeds the previous position and checks every adjacent pair. Separate probes exercise a duplicate, a stalled cursor and a valid stream that exceeds the configured page budget.

## Implementation

Install the required packages in a virtual environment with `python -m pip install mcp==2.4.1 pydantic==2.14.4`.

Save as `mcp-client-implementation.py` and run `python mcp-client-implementation.py` with Python 3.11 or newer.

```python
# dependency mcp==2.4.1 pydantic==2.14.4
# environment mcp
import asyncio
from mcp import Client
from mcp.server import MCPServer
from pydantic import BaseModel, ConfigDict, Field

server = MCPServer("Modules")

class Batch(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")
    ids: list[int] = Field(max_length=2)
    cursor: int | None

@server.tool()
def modules(after: int) -> Batch:
    """List module IDs after a known position."""
    rows = [i for i in (3, 7, 11) if i > after]
    return Batch(ids=rows[:2], cursor=rows[1] if len(rows)>2 else None)

def validate(batch, start):
    keys = [start] + batch.ids
    if any(a >= b for a, b in zip(keys, keys[1:])):
        raise ValueError("duplicate or old key")
    if batch.cursor is not None:
        if not batch.ids or batch.cursor != keys[-1]:
            raise ValueError("bad continuation")

async def collect(client, budget):
    tools = await client.list_tools()
    if "modules" not in {t.name for t in tools.tools}:
        raise LookupError("missing tool")
    start, result = 0, []
    for _ in range(budget):
        r = await client.call_tool("modules", {"after": start})
        if r.is_error:
            raise RuntimeError("read failed")
        page = Batch.model_validate(r.structured_content)
        validate(page, start)
        result.extend(page.ids)
        if page.cursor is None:
            return result
        start = page.cursor
    raise RuntimeError("page budget")

async def main():
    async with asyncio.timeout(10), Client(server) as client:
        rows = await collect(client, 3)
        assert rows == [3, 7, 11]
        print(rows)
        try:
            await collect(client, 1)
        except RuntimeError as e:
            assert str(e) == "page budget"
            print(e)
        else:
            raise AssertionError()
    for ids, cursor in [([4, 4], None), ([8], 3)]:
        try:
            validate(Batch(ids=ids, cursor=cursor), 3)
        except ValueError as e:
            print(e)
        else:
            raise AssertionError()

asyncio.run(main())
```

```text
[3, 7, 11]
page budget
duplicate or old key
bad continuation
```

## Reading the result

The first request consumes two IDs and passes 7 to the next. Only the terminal page releases the completed list. Under a one-page budget, the temporary list becomes unreachable when the exception unwinds. A retry can start from zero without undoing any published records.

Validation costs linear time in received IDs. Buffering also requires linear space. For large imports stage rows under a new generation in a database and atomically switch the active generation. This tiny server has one discovery page. A general implementation must follow discovery pagination separately, restrict response bytes before decoding, and verify tool identity against a trusted server configuration.

## Interview questions

### Can the client prove the list is exhaustive?

It can verify ordering and the terminal signal. Completeness against a database requires additional trust or an independent snapshot manifest.

### Would a set fix duplicate IDs?

It could hide an upstream ordering bug. Detect the violation explicitly so that consumers can keep the last known good generation.

### When is a failed page safe to retry?

A side-effect-free read against the same snapshot can usually be retried within the remaining deadline. A changed snapshot can require restarting the import.

## Revision

Validate each transition, stop on exhaustion or a hard limit, and expose only a coherent result.
