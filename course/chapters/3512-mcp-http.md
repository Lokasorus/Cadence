{"id": "mcp-http", "p": "ai", "g": "Agentic AI", "title": "Streamable HTTP", "level": "Advanced", "tags": ["Connect to a real Streamable HTTP endpoint on loopback", "MCP"], "prerequisites": "HTTP, async context managers and MCP transports", "related": ["mcp-stdio", "mcp-transports", "mcp-servers"], "sources": {"MCP · Streamable HTTP transport": "https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http", "MCP · Transport overview": "https://modelcontextprotocol.io/specification/2026-07-28/basic/transports", "MCP · July 2026 changes": "https://modelcontextprotocol.io/specification/2026-07-28/changelog", "MCP Python SDK · Building a client": "https://modelcontextprotocol.github.io/python-sdk/client/"}, "date": "2027-01-01", "module": "MCP"}

## Connect to a real Streamable HTTP endpoint on loopback

A team wants several study clients to use a shared course service. Launching a separate copy of the catalog for each client would make updates difficult to coordinate. Streamable HTTP lets the server run as an independent service while clients send protocol messages to its endpoint.

In the July 2026 binding, client messages travel through HTTP POST requests. Depending on the operation and response format, a request can receive one JSON reply or a request-scoped stream of server-sent events. An operation that returns a small number does not need to produce a long stream. The client must still support the appropriate response semantics.

## Separate HTTP lifetime from course state

A connection can be reused to reduce overhead. The modern protocol carries version and capability information per request. A server that needs cross-call application state should expose an explicit resource identity or handle. Do not assume a network connection represents a particular authenticated learner.

The example binds a server to an operating-system-assigned loopback port. It keeps the bound socket open while handing it to Uvicorn. This avoids choosing an apparently unused port, closing it and racing another process for the same address. Use a bounded startup check before invoking the client.

```dot
"Local catalog" -> "MCP HTTP application"
"MCP HTTP application" -> "Loopback listener"
"Client" -> "POST to MCP endpoint"
"POST to MCP endpoint" -> "Loopback listener"
"Loopback listener" -> "JSON or event response"
"JSON or event response" -> "Client"
```

## Worked example

Run an ASGI application and a protocol client in one event loop. The request still travels through a real TCP socket. Test both response modes for a short read-only operation. Ask for a duration and verify that a separate request sees the same service. Stop the server in a finally block.

## Implementation

Install the required packages in a virtual environment with `python -m pip install mcp==2.4.1 uvicorn==0.58.0`.

Save as `mcp-http.py` and run `python mcp-http.py` with Python 3.11 or newer.

```python
# dependency mcp==2.4.1 uvicorn==0.58.0
# environment mcp
import asyncio
import socket
import uvicorn
from mcp import Client
from mcp.server import MCPServer

catalog = MCPServer("CourseHTTP")

@catalog.tool()
def minutes(topic: str) -> int:
    """Read one published duration in whole minutes."""
    return {"graphs": 25, "queues": 12}[topic]

async def serve_once(use_json):
    print('JSON' if use_json else 'SSE')
    app = catalog.streamable_http_app(stateless_http=True, json_response=use_json)
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as listener:
        listener.bind(("127.0.0.1", 0))
        port = listener.getsockname()[1]
        config = uvicorn.Config(app, host="127.0.0.1", port=port,
                                log_level="error", access_log=False)
        runner = uvicorn.Server(config)
        task = asyncio.create_task(runner.serve(sockets=[listener]))
        try:
            async with asyncio.timeout(10):
                while not runner.started:
                    if task.done():
                        await task
                        raise RuntimeError("startup failed")
                    await asyncio.sleep(0.01)
            async with Client(f"http://127.0.0.1:{port}/mcp",
                              read_timeout_seconds=5) as client:
                print([t.name for t in (await client.list_tools()).tools])
                for name in ["graphs", "queues"]:
                    reply = await client.call_tool("minutes", {"topic": name})
                    assert not reply.is_error
                    print(name, reply.structured_content["result"])
        finally:
            runner.should_exit = True
            await asyncio.wait_for(task, timeout=10)
        assert task.done()

async def main():
    await serve_once(True)
    await serve_once(False)

asyncio.run(main())
```

```text
JSON
['minutes']
graphs 25
queues 12
SSE
['minutes']
graphs 25
queues 12
```

## Reading the result

The endpoint listens only on the local machine. The client discovers the minutes tool and receives twenty-five and twelve through two calls. The test covers HTTP startup, discovery, request encoding, result decoding and shutdown using the installed SDK. The first run requests JSON responses. The second starts the server in event-stream mode and verifies the same application results.

A public deployment requires additional controls, including authenticated access, appropriate origin validation and a protected network path. Avoid exposing this unauthenticated teaching server outside loopback. Include connection and request limits, monitor response status and ensure that closing a slow client releases resources.

## Plan for different failure points

A client deadline can expire before an operation reaches the server, during execution or while the response is returning. Reads can often be retried with a remaining-time budget. A write with a lost response needs a separate replay policy. Record operation IDs and outcomes independently from HTTP status to diagnose ambiguous cases.

## Interview questions

### Why use an assigned port?

The operating system can choose a free local port for the test. Reading the assigned address from the same bound socket avoids a second bind race.

### Does Streamable HTTP always stream model tokens?

It transports protocol messages. A single JSON result is sufficient for this exercise, and an event stream may carry other kinds of progress information.

### What would a disconnect test add?

Cancel a read while the service is still working and check whether resources are released. The two successful runs establish the normal response paths only.

## Revision

Use a shared HTTP endpoint for independent clients. Test readiness, real request delivery and shutdown, and keep transport lifetime separate from application identity.
