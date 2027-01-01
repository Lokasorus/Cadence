{"id": "capstone-mcp", "p": "ai", "g": "Agentic AI", "title": "MCP assistant", "level": "Advanced", "tags": ["Build an MCP study assistant that checks a tool result against a resource", "Projects"], "prerequisites": "MCP clients, resource discovery and typed tools", "related": ["mcp-agent", "mcp-security", "mcp-implementation"], "sources": {"MCP Python SDK · Servers and clients": "https://modelcontextprotocol.github.io/python-sdk/", "MCP Python SDK · Building a client": "https://modelcontextprotocol.github.io/python-sdk/client/", "MCP · Resources, July 2026": "https://modelcontextprotocol.io/specification/2026-07-28/server/resources", "MCP · Tools, July 2026": "https://modelcontextprotocol.io/specification/2026-07-28/server/tools"}, "date": "2027-01-01", "module": "Projects"}

## Build an MCP study assistant that checks a tool result against a resource

A student asks which chapter to read after queues. The catalogue service exposes a tool that recommends the next lesson and a resource containing the approved reading order. A host can use the tool for convenience while checking its suggestion against the current catalogue before showing a link.

The host decides which service and capability to use. The model or learner supplies a topic. The service provides a recommendation with a catalogue revision. The host reads an approved resource from a fixed URI, verifies that the revisions match and checks the proposed transition. No resource URI or arbitrary operation is accepted from the model.

## Explain disagreement

A tool and resource can be served from different cache generations. A recommendation for a stale edition should trigger a refresh rather than a misleading link. A matching revision with an invalid transition indicates a different contract failure. A final lesson legitimately has no successor. An unknown topic needs clarification.

This project uses one in-process Python SDK server with two interfaces. Agreement checks consistency, not independence of trust. A compromised catalogue could misrepresent both surfaces. A stronger architecture would compare against a separately maintained, trusted curriculum snapshot.

```dot
"topic" -> "approved tool"
"approved tool" -> "recommendation"
"fixed catalogue URI" -> "read resource"
"read resource" -> "verify revision and edge"
"recommendation" -> "verify revision and edge"
"verify revision and edge" -> "next lesson or hold"
```

## Worked example

The miniature curriculum has three topics. The assistant discovers the expected tool, reads a JSON resource and validates the response as a typed model. The program exercises an ordinary transition, the final topic, an unknown entry and two inconsistent proposals.

## Implementation

Install the required packages in a virtual environment with `python -m pip install mcp==2.4.1 pydantic==2.14.4`.

Save as `capstone-mcp.py` and run `python capstone-mcp.py` with Python 3.11 or newer.

```python
# dependency mcp==2.4.1 pydantic==2.14.4
# environment mcp
import asyncio
from mcp import Client
from mcp.server import MCPServer
from pydantic import BaseModel, ConfigDict

server = MCPServer("Study order")
uri = "study://catalogue/order"

class Order(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")
    revision: int
    topics: list[str]

class Choice(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")
    revision: int
    following: str | None

order = Order(revision=3, topics=["arrays","queues","graphs"])

@server.resource(uri)
def catalogue() -> str:
    """Read the published order."""
    return order.model_dump_json()

@server.tool()
def successor(topic: str) -> Choice:
    """Return the next topic in the catalogue."""
    i = order.topics.index(topic) + 1
    name = order.topics[i] if i < len(order.topics) else None
    return Choice(revision=order.revision, following=name)

def verify(book, topic, proposal):
    if book.revision != proposal.revision:
        return "refresh"
    if len(set(book.topics)) != len(book.topics):
        return "review"
    i = book.topics.index(topic)
    allowed = book.topics[i+1:i+2]
    expected = allowed[0] if allowed else None
    if proposal.following != expected:
        return "review"
    return "finished" if expected is None else "read " + expected

async def advise(c, topic):
    data = await c.read_resource(uri)
    book = Order.model_validate_json(data.contents[0].text)
    if topic not in book.topics:
        return "clarify"
    r = await c.call_tool("successor", {"topic":topic})
    if r.is_error:
        return "unavailable"
    return verify(book, topic, Choice.model_validate(r.structured_content))

async def main():
    async with asyncio.timeout(10), Client(server) as c:
        assert "successor" in {t.name for t in (await c.list_tools()).tools}
        outcomes = [await advise(c, t) for t in ("queues","graphs","unknown")]
        assert outcomes == ["read graphs","finished","clarify"]
        print(outcomes)
    assert verify(order,"queues",Choice(revision=2, following="graphs")) == "refresh"
    assert verify(order,"queues",Choice(revision=3, following="arrays")) == "review"

asyncio.run(main())
```

```text
['read graphs', 'finished', 'clarify']
```

## Reading the result

The host declines the unknown topic before invoking the tool. For queues it validates the successor against the array slice immediately after the current position. An empty slice represents a legitimate end. The local checks also reject conflicting results under matching and mismatched revisions.

Scanning the full order costs linear time per query. A host can cache a validated ID-to-successor map under a revision and access scope. A larger catalogue may expose a narrow read for the relevant neighborhood. Handle discovery paging, resource size bounds, invalid content types and transport errors before using a remote server. Keep the service credential separate from model-visible data.

## Interview questions

### Why use MCP when this rule could run locally?

The example teaches service integration and consistency checks. A small immutable order embedded in one app would be simpler to compute locally.

### What if the curriculum permits several next lessons?

Represent permitted edges as a set and validate membership, prerequisites and user access before showing a recommendation.

### How should the host handle repeated revision mismatch?

Refresh within a small budget, then report temporary unavailability and log the mismatched revision numbers. Avoid looping indefinitely.

## Revision

Discover a reviewed capability, keep resource selection under host control and verify the proposed edge against a compatible edition.
