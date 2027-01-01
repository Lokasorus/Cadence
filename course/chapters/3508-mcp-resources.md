{"id": "mcp-resources", "p": "ai", "g": "Agentic AI", "title": "Resources", "level": "Intermediate", "tags": ["Read a versioned resource through a URI template", "MCP"], "prerequisites": "URIs, read-only data and source revisions", "related": ["mcp-servers", "mcp-hosts", "rag-citations"], "sources": {"MCP · Resources, July 2026": "https://modelcontextprotocol.io/specification/2026-07-28/server/resources", "MCP Python SDK · Servers and clients": "https://modelcontextprotocol.github.io/python-sdk/", "MCP · Server concepts": "https://modelcontextprotocol.io/docs/learn/server-concepts"}, "date": "2027-01-01", "module": "MCP"}

## Read a versioned resource through a URI template

A learner bookmarks the queue definition used in an answer. The course editor later updates the guide. If the saved citation points only to “the current queue lesson”, the reader may never be able to inspect the original evidence. A resource design can make the distinction between a current entry point and a stable edition explicit.

MCP resources expose addressable content through URIs. A concrete resource such as a catalog index can be listed directly. A resource template describes a family of URIs that clients can construct with parameters. The server is responsible for resolving those parameters against the resources the current reader may access.

## Choose what the identifier promises

A latest-edition index can change frequently. A URI containing an immutable revision can identify one exact record if the backing store preserves it. Putting a number in the URI does not enforce immutability by itself. The application needs a policy preventing in-place edits to published versions.

A read can return several content items. Text items have text, while binary items use a different representation. Check the returned URI and media type before passing data into a text renderer. A host should place a bound on content size and show when a record is unavailable or too large.

```dot
"List concrete resources" -> "Current index"
"List templates" -> "Revision URI pattern"
"Current index" -> "Choose edition"
"Revision URI pattern" -> "Choose edition"
"Choose edition" -> "Read exact URI"
"Read exact URI" -> "Quote with revision"
```

## Worked example

Expose an index and a template for two editions of the same lesson. First inspect the concrete resource list and the separate template list. Read both editions, preserve their addresses alongside the content and verify that their answers remain distinct.

## Implementation

Install the required packages in a virtual environment with `python -m pip install mcp==2.4.1`.

Save as `mcp-resources.py` and run `python mcp-resources.py` with Python 3.11 or newer.

```python
# dependency mcp==2.4.1
# environment mcp
import asyncio
from mcp import Client
from mcp.server import MCPServer

server = MCPServer("Handbook")
docs = {"v1": "A queue serves arrivals in order.",
        "v2": "A FIFO queue removes the earliest arrival first."}

@server.resource("study://handbook/index")
def index() -> str:
    return "queues v2"

@server.resource("study://handbook/queues/{edition}")
def queues(edition: str) -> str:
    if edition not in docs:
        raise ValueError("unknown edition")
    return docs[edition]

async def read(client, uri):
    result = await client.read_resource(uri)
    if len(result.contents) != 1:
        raise ValueError("expected one passage")
    item = result.contents[0]
    if str(item.uri) != uri or item.mime_type != "text/plain":
        raise ValueError("incompatible resource")
    return uri, item.text

async def main():
    async with Client(server) as client:
        fixed = (await client.list_resources()).resources
        patterns = (await client.list_resource_templates()).resource_templates
        print([str(r.uri) for r in fixed])
        print([p.uri_template for p in patterns])
        _, pointer = await read(client, "study://handbook/index")
        topic, current = pointer.split()
        assert topic == "queues" and current in docs
        prefix = "study://handbook/queues/"
        previous = await read(client, prefix + "v1")
        newest = await read(client, prefix + current)
        print(*previous)
        print(*newest)
        assert previous[1] != newest[1]

asyncio.run(main())
```

```text
['study://handbook/index']
['study://handbook/queues/{edition}']
study://handbook/queues/v1 A queue serves arrivals in order.
study://handbook/queues/v2 A FIFO queue removes the earliest arrival first.
```

## Reading the result

The index appears in the concrete list. The parameterized address appears in the template list, so the server does not need to publish one entry per edition. The current pointer resolves to v2. The earlier v1 address still returns its original sentence. Both can be linked to the corresponding answer.

The example uses a tiny known vocabulary of version identifiers. For general URI templates, use a conforming expansion library and validate the parameters on the server. Resolve resource identities against a controlled store. Do not interpret arbitrary submitted names as filesystem paths.

## Cache and invalidation

A stable edition may be reusable longer than a mutable index, subject to access and retention rules. Cache entries should include the server and relevant authorization scope. An edition removed for privacy reasons may need to disappear from stored excerpts as well as from the source catalog.

## Interview questions

### Why use a template instead of listing every URI?

A large collection may have many combinations of topic and version. A template describes the shape while a separate index or search operation helps choose actual values.

### Does a successful resource read prove the claim in an answer?

It proves the content was obtained. The assistant must still check whether the selected passage supports the claim and whether that edition applies.

### How should a host handle an unknown media type?

Preserve the type and source, avoid rendering it as ordinary text and use an appropriate controlled viewer or explain that the format is unsupported.

## Revision

Distinguish mutable index resources from stable evidence. Discover templates separately, validate returned content and keep the precise URI with every citation.
