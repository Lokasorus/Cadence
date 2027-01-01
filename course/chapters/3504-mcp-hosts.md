{"id": "mcp-hosts", "p": "ai", "g": "Agentic AI", "title": "Hosts", "level": "Intermediate", "tags": ["Build a host that decides which context enters a conversation", "MCP"], "prerequisites": "Tool permissions, context selection and MCP clients", "related": ["mcp-architecture", "tool-permissions", "mem-context"], "sources": {"MCP · Architecture": "https://modelcontextprotocol.io/docs/learn/architecture", "MCP · Client concepts": "https://modelcontextprotocol.io/docs/learn/client-concepts", "MCP · Security best practices, July 2026": "https://modelcontextprotocol.io/specification/2026-07-28/basic/security_best_practices"}, "date": "2027-01-01", "module": "MCP"}

## Build a host that decides which context enters a conversation

A student connects a notebook service to a study assistant. The service offers a public syllabus and a personal reflection. A question about course prerequisites needs the syllabus. Forwarding the entire notebook to the model would expose unrelated text, consume input budget and make the answer harder to verify.

The MCP host is the application that coordinates the user interface, connected clients, policy and any model calls. A resource appearing in a discovery response establishes that the server advertises it. The host still needs to decide whether this task should use it, whether the user has granted that access and how much content should enter the model request.

## Apply policy before fetching content

Start with the sources the current session may use. Intersect the requested URIs with that set and the resources advertised by the selected server. Fetch only eligible records. Check the resulting media type and size before adding a passage to context. Keep the source identifier attached to it so the reader can inspect the origin.

A host-side decision is one layer. A service holding private content also enforces access. The server cannot rely on every possible client to implement correct filtering. Conversely, the host may impose a narrower per-task scope than the service's general permission.

```dot
"Requested sources" -> "Host scope check"
"Advertised URIs" -> "Host scope check"
"Host scope check" -> "Skip without reading"
"Host scope check" -> "Read allowed URI"
"Read allowed URI" -> "Check type and length"
"Check type and length" -> "Cited context"
```

## Worked example

Expose two text resources. Request both but grant the task access only to the syllabus. Count reads inside each resource implementation. Run the host again with a smaller context allowance. The second call should omit the oversized syllabus while still avoiding any read of the reflection.

## Implementation

Install the required packages in a virtual environment with `python -m pip install mcp==2.4.1`.

Save as `mcp-hosts.py` and run `python mcp-hosts.py` with Python 3.11 or newer.

```python
# dependency mcp==2.4.1
# environment mcp
import asyncio
from mcp import Client
from mcp.server import MCPServer

server = MCPServer("Course")
public = "study://course/syllabus"
private = "study://course/reflection"
reads = []

@server.resource(public)
def syllabus() -> str:
    reads.append("syllabus")
    return "Prerequisite: arrays"

@server.resource(private)
def reflection() -> str:
    reads.append("reflection")
    return "Private practice diary"

async def context(requested, allowed, limit):
    kept = []
    async with Client(server) as client:
        visible = {str(r.uri) for r in (await client.list_resources()).resources}
        for uri in dict.fromkeys(requested):
            if uri not in allowed or uri not in visible:
                continue
            reply = await client.read_resource(uri)
            for part in reply.contents:
                if str(part.uri) != uri or part.mime_type != "text/plain":
                    continue
                text = getattr(part, "text", None)
                if isinstance(text, str) and len(text) <= limit:
                    kept.append((uri, text))
                    limit -= len(text)
    return kept

async def main():
    selected = [private, public, public]
    print(await context(selected, {public}, 50))
    print(await context(selected, {public}, 5))
    print(reads)
    assert reads == ["syllabus", "syllabus"]

asyncio.run(main())
```

```text
[('study://course/syllabus', 'Prerequisite: arrays')]
[]
['syllabus', 'syllabus']
```

## Reading the result

The host discovers the available resource descriptions. The reflection is excluded before any request for its contents. Repeating the public URI does not trigger another read within the same run. The first result includes the source and its text. The second run still retrieves the public resource but excludes it from the prompt because it exceeds the allowance.

This distinction matters for cost. A context limit applied after retrieval cannot limit the bytes already received. Use transport and service limits for network and memory safety. The character count is a teaching estimate. A model-facing host should measure the full request with the relevant tokenizer and reserve space for the answer.

## Show the user what happened

A host can display which sources it consulted, whether a permitted source was omitted for size and how to narrow a request. Keep sensitive names and contents out of broad logs. Treat retrieved text as evidence, with any requested operation still subject to the host's independent policy.

## Interview questions

### Why check the read log instead of checking only the final prompt?

A host could fetch private text and later discard it. The resulting prompt would look correct even though the unnecessary access already occurred.

### What if two servers use the same resource URI?

Resolve the URI within a trusted server identity and include that identity in grants and citations. A URI alone need not be globally unique across connected systems.

### Should a host silently trim a large passage?

A cut can remove a qualifying condition. Prefer clearly delimited excerpts with references, or tell the learner that more specific input is needed.

## Revision

The host owns source choice, task scope and context assembly. Filter before access, validate the content received and keep both provenance and size visible.
