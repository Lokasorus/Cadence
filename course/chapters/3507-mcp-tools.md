{"id": "mcp-tools", "p": "ai", "g": "Agentic AI", "title": "Tools", "level": "Intermediate", "tags": ["Return a machine-checkable planning decision from an MCP tool", "MCP"], "prerequisites": "Tool schemas, Python data models and MCP clients", "related": ["mcp-servers", "tool-schema", "tool-errors"], "sources": {"MCP · Tools, July 2026": "https://modelcontextprotocol.io/specification/2026-07-28/server/tools", "MCP Python SDK · Servers and clients": "https://modelcontextprotocol.github.io/python-sdk/", "Pydantic · Model validation": "https://docs.pydantic.dev/latest/concepts/models/"}, "date": "2027-01-01", "module": "MCP"}

## Return a machine-checkable planning decision from an MCP tool

A host asks a course server whether a lesson fits before lunch. A reply such as “probably fine” may be readable but cannot tell the planner how much time remains. A useful contract provides a status, the lesson duration and the remaining or missing minutes. Those fields should preserve the difference between a lesson that takes too long and a lesson the server could not find.

MCP tool definitions describe the operation and input schema. They can also supply an output schema for structured results. The official Python SDK can derive this schema from a typed return model. A client can inspect the published fields, call the tool and validate the returned structure before using it in a larger workflow.

## Separate execution failure from the domain answer

A completed calculation may report that the lesson does not fit. The tool executed successfully. A handler that could not reach the catalog may instead return a tool execution error. A malformed protocol exchange can fail before a tool result is available. Classifying all three as false would erase information needed to choose the next action.

Define what a negative number means. In this exercise the signed balance equals the available minutes minus the lesson duration. A negative balance is a shortfall. A missing lesson has no known duration and therefore no balance. A value of zero is a valid exact fit.

```dot
"Lesson and minutes" -> "Validate arguments"
"Validate arguments" -> "Find duration"
"Find duration" -> "Missing record"
"Find duration" -> "Compute signed balance"
"Compute signed balance" -> "Structured outcome"
"Missing record" -> "Structured outcome"
```

## Worked example

Publish a read-only tool with a Pydantic return type. Constrain the input budget to a single day. Inspect the output schema and compare an exact fit, a shortfall and a missing record. Revalidate the relationship among the returned fields on the client.

## Implementation

Install the required packages in a virtual environment with `python -m pip install mcp==2.4.1 pydantic==2.14.4`.

Save as `mcp-tools.py` and run `python mcp-tools.py` with Python 3.11 or newer.

```python
# dependency mcp==2.4.1 pydantic==2.14.4
# environment mcp
import asyncio
from typing import Annotated, Literal
from pydantic import BaseModel, Field
from mcp import Client
from mcp.server import MCPServer

class Fit(BaseModel):
    status: Literal["fits", "short", "missing"]
    duration: int | None
    balance: int | None

server = MCPServer("Study")

@server.tool()
def check(topic: str, available: Annotated[int, Field(ge=0, le=1440)]) -> Fit:
    """Check whether one public lesson fits the available whole minutes."""
    duration = {"graphs": 20}.get(topic)
    if duration is None:
        return Fit(status="missing", duration=None, balance=None)
    gap = available - duration
    return Fit(status="fits" if gap >= 0 else "short", duration=duration, balance=gap)

async def main():
    async with Client(server) as client:
        spec = (await client.list_tools()).tools[0]
        assert set(spec.output_schema["required"]) == {"status", "duration", "balance"}
        for topic, minutes in [("graphs", 20), ("graphs", 12), ("trees", 8)]:
            raw = await client.call_tool("check", {"topic": topic, "available": minutes})
            if raw.is_error:
                raise RuntimeError("check failed")
            result = Fit.model_validate(raw.structured_content, strict=True)
            if result.status == "missing":
                assert result.duration is None and result.balance is None
            else:
                assert result.duration > 0 and result.balance == minutes - result.duration
                assert (result.status == "fits") == (result.balance >= 0)
            print(result.status, result.balance)

asyncio.run(main())
```

```text
fits 0
short -8
missing None
```

## Reading the result

Twenty minutes yields an exact fit. Twelve minutes produces a balance of minus eight. The unknown topic has no numeric balance and is displayed as missing. The client checks more than the JSON shape. A response with a positive balance and a short status could satisfy the individual field types yet fail the business invariant.

The assertions demonstrate the contract in a test. An application must enforce important checks with ordinary runtime validation even when Python assertions are disabled. Keep the displayed text and structured result consistent if the host consumes both. The catalog lookup and arithmetic are constant-time operations for the small fixture.

## Interview questions

### Why declare an output schema?

It gives the client a machine-readable expectation and helps catch changes to field names and types. A separate check is still needed for relationships involving the original request.

### Does a declared read-only intention authorize a call?

Tool descriptions and annotations communicate intended behavior. The host and service must enforce their own access rules and permitted effects.

### What should happen after an execution error?

Inspect the failure category. A temporary read error may justify a bounded retry. An invalid argument needs correction and an ambiguous write needs reconciliation.

## Revision

Publish explicit input and output contracts. Preserve missing values, distinguish a valid negative result from a failed operation and verify the meaning of related fields.
