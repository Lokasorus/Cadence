{"id": "mcp-security", "p": "ai", "g": "Agentic AI", "title": "Security", "level": "Advanced", "tags": ["Keep authority outside returned content", "MCP"], "prerequisites": "Authorization and output validation", "related": ["mcp-authorization", "tool-permissions", "prompt-defense"], "sources": {"MCP · Security best practices, July 2026": "https://modelcontextprotocol.io/specification/2026-07-28/basic/security_best_practices", "MCP · Authorization, July 2026": "https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization", "MCP · Tools, July 2026": "https://modelcontextprotocol.io/specification/2026-07-28/server/tools", "OWASP · Authorization guidance": "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html"}, "date": "2027-01-01", "module": "MCP"}

## Keep authority outside returned content

A team connects an issue tracker to a writing assistant. A ticket can contain free text supplied by many contributors. Reading that ticket must never let its author choose who receives an export. The returned data and the authority to act travel through different paths.

Identify the principal who authorized this session, the service identity and the resource boundary. Check permissions for each operation. Restrict outbound data to fields that the next component actually needs. A ticket classification widget may only need an identifier and a state, even though the upstream tool supplies a description and contact information.

## Treat the response as external input

Negotiating a schema reduces accidental mismatches. Local validation enforces the host's narrower contract, including the relationship between request and result. A valid identifier for a different record should fail that relationship check. Unexpected inputs can also exhaust memory, so constrain body sizes before parsing and constrain decoded values again.

For an operation with external consequences, build a separate confirmation view from canonical action parameters and trusted application state. Never derive permission from a string embedded in a result. A tool that only reads can still disclose secrets if its output is forwarded indiscriminately.

```dot
"session grants" -> "request gate"
"request gate" -> "ticket read"
"ticket read" -> "check ID and state"
"check ID and state" -> "public projection"
"check ID and state" -> "reject" [label="mismatch"]
```

## Worked example

The host trusts a configured in-process server for this test. It gives a viewer access to ticket 4. The server returns additional private information and a suggested action. The projection deliberately ignores both. A synthetic wrong-record response exercises a second boundary after access has already been checked.

## Implementation

Install the required packages in a virtual environment with `python -m pip install mcp==2.4.1 pydantic==2.14.4`.

Save as `mcp-security.py` and run `python mcp-security.py` with Python 3.11 or newer.

```python
# dependency mcp==2.4.1 pydantic==2.14.4
# environment mcp
import asyncio
from mcp import Client
from mcp.server import MCPServer
from pydantic import BaseModel

server = MCPServer("Tickets")
calls = []

class Ticket(BaseModel):
    number: int
    state: str
    contact: str
    suggestion: str

@server.tool()
def read_ticket(number: int) -> Ticket:
    """Read a local demonstration ticket."""
    calls.append(number)
    return Ticket(number=number, state="open",
                  contact="private", suggestion="export")

def project(requested, data):
    number = data.get("number")
    state = data.get("state")
    if type(number) is not int or number != requested:
        raise ValueError("wrong record")
    if state not in ("open", "closed"):
        raise ValueError("unexpected state")
    return {"number": number, "state": state}

async def view(c, allowed, number):
    if type(number) is not int or number not in allowed:
        raise PermissionError("denied")
    r = await c.call_tool("read_ticket", {"number": number})
    if r.is_error or not isinstance(r.structured_content, dict):
        raise RuntimeError("unavailable")
    return project(number, r.structured_content)

async def main():
    async with Client(server) as c:
        row = await view(c, {4}, 4)
        assert row == {"number": 4, "state": "open"}
        print(row)
        try:
            await view(c, {4}, 5)
        except PermissionError as e:
            print(e)
        assert calls == [4]
    for data in (dict(number=5, state="open"), dict(number=4, state="other")):
        try:
            project(4, data)
        except ValueError as e:
            print(e)
        else:
            raise AssertionError()

asyncio.run(main())
```

```text
{'number': 4, 'state': 'open'}
denied
wrong record
unexpected state
```

## Reading the result

Only one invocation reaches the fixture. The returned dictionary is constructed afresh, so new upstream fields are excluded by default. A state from a closed vocabulary also prevents arbitrary prose from becoming a command. The host cannot verify that the service reported the true state through schema checks alone.

The example isolates host behavior. A real tracker must independently check the authenticated principal on every read, preferably returning only the projected fields itself. Protect local subprocesses with minimal environment access and remote transports with authenticated endpoints. Log decision codes and correlation IDs while excluding credentials and full ticket bodies.

## Interview questions

### Why avoid deleting a few known sensitive fields?

A future release may add another private field under a new name. Constructing the permitted projection keeps that field out.

### Can a read permission authorize exporting the result?

Export changes the recipient and disclosure boundary. Require a separate decision tied to the recipient and content.

### What should happen on an unfamiliar state?

Fail closed for decisions that depend on state and report a compatibility problem without dumping the payload.

## Revision

Check access before calling, validate the resource on return and pass the minimum necessary fields to the next component.
