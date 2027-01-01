{"id": "mcp-stdio", "p": "ai", "g": "Agentic AI", "title": "STDIO", "level": "Intermediate", "tags": ["Launch a local MCP server over standard input and output", "MCP"], "prerequisites": "Child processes, stream framing and async clients", "related": ["mcp-transports", "mcp-clients"], "sources": {"MCP · Standard input and output transport": "https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/stdio", "MCP Python SDK · Building a client": "https://modelcontextprotocol.github.io/python-sdk/client/", "MCP · Build a server": "https://modelcontextprotocol.io/docs/develop/build-server"}, "date": "2027-01-01", "module": "MCP"}

## Launch a local MCP server over standard input and output

A personal tutor needs to read a small local glossary. A separate server process can own the glossary while the host uses a standard protocol client. The host starts the process and communicates through its standard streams. This design avoids opening a listening network port for a local integration.

The server reads protocol messages from standard input and writes them to standard output. Standard error is available for diagnostics. A banner, progress message or debugging print sent to the server's standard output can be mistaken for a protocol frame. Keep normal application output in the parent process and server diagnostics on the appropriate channel.

## Make startup deterministic

Use an explicit executable, a known script path and a fixed argument list. The exercise uses the Python executable running the client, so the child sees the same installed MCP package. A flag selects which role the file plays. The entry-point guard prevents the client from spawning another client repeatedly.

A child process is a separate process, but it still runs with permissions supplied by the operating system and host. Launch only a reviewed executable with the minimum environment it needs. A local subprocess does not automatically provide a security sandbox.

```dot
"Parent client" -> "Launch reviewed script"
"Launch reviewed script" -> "Child server"
"Parent client" -> "Child stdin"
"Child stdin" -> "Child server"
"Child server" -> "Protocol stdout"
"Protocol stdout" -> "Parent client"
"Child server" -> "Diagnostic stderr"
```

## Worked example

Save the example as one Python file and run it normally. The parent starts another copy with the server flag. The child publishes a glossary tool and returns its process ID alongside the definition. Verify that the handler really ran in another process without printing a variable process ID in the expected output.

## Implementation

Install the required packages in a virtual environment with `python -m pip install mcp==2.4.1`.

Save as `mcp-stdio.py` and run `python mcp-stdio.py` with Python 3.11 or newer.

```python
# dependency mcp==2.4.1
# environment mcp
import asyncio
import os
import sys
from pathlib import Path
from pydantic import BaseModel
from mcp import Client, StdioServerParameters
from mcp.server import MCPServer

class Entry(BaseModel):
    meaning: str
    process: int

server = MCPServer("LocalGlossary")

@server.tool()
def define(term: str) -> Entry:
    """Read a supported glossary term in the local process."""
    words = {"FIFO": "first in first out", "LIFO": "last in first out"}
    return Entry(meaning=words.get(term, "unknown"), process=os.getpid())

async def parent():
    config = StdioServerParameters(command=sys.executable,
        args=[str(Path(__file__).resolve()), "--server"])
    async with Client(config, read_timeout_seconds=10) as client:
        names = [op.name for op in (await client.list_tools()).tools]
        print(names)
        for term in ["FIFO", "LIFO"]:
            reply = await client.call_tool("define", {"term": term})
            assert not reply.is_error
            entry = Entry.model_validate(reply.structured_content)
            assert entry.process != os.getpid()
            print(term, entry.meaning)
    print("client closed")

if __name__ == "__main__":
    if sys.argv[1:] == ["--server"]:
        server.run(transport="stdio")
    else:
        asyncio.run(parent())
```

```text
['define']
FIFO first in first out
LIFO last in first out
client closed
```

## Reading the result

The client first discovers define. The two calls reuse the connected child and return different meanings. The process assertion distinguishes this test from the earlier in-memory fixtures. Leaving the client context releases the transport and initiates cleanup of the child. Only the parent prints the results intended for the reader.

The program needs to run as a file because the child receives its absolute path. A notebook cell without a file path would require a separately saved server entry point. The child also needs its dependencies installed under the chosen executable. These two details explain many cases where a command works interactively but fails when started by a host.

## Diagnose a failed launch

Separate process creation, protocol discovery and handler execution in the logs. If no operation can be listed, check the executable path, import availability and diagnostic stream. A slow handler after successful discovery is a different problem. Bound startup and read time in a production supervisor and clean up on cancellation.

## Interview questions

### Why send logs to standard error?

Standard output carries machine-readable protocol frames. Mixing ordinary text with those frames can corrupt the exchange.

### How can the host reduce startup cost?

Keep a healthy client and child available for several requests when the access scope allows it. Measure cold start separately from the time taken by each tool call.

### Should the host repeat a write when the child closes unexpectedly?

First determine whether the effect may have happened. Reconcile the logical operation identity or obtain an authoritative status before retrying.

## Revision

Use explicit startup parameters and separate protocol output from diagnostics. Exercise a real child process, manage its lifetime and distinguish startup failures from tool failures.
