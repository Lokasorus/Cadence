{"id": "mcp-agent", "p": "ai", "g": "Agentic AI", "title": "Connecting agents", "level": "Advanced", "tags": ["Connect a decision loop to a narrow MCP capability", "MCP"], "prerequisites": "Tool calls and host permissions", "related": ["mcp-hosts", "agent-loop", "tool-selection"], "sources": {"MCP · Build a client": "https://modelcontextprotocol.io/docs/develop/build-client", "MCP Python SDK · Building a client": "https://modelcontextprotocol.github.io/python-sdk/client/", "Anthropic · Building effective agents": "https://www.anthropic.com/engineering/building-effective-agents", "MCP · Tools, July 2026": "https://modelcontextprotocol.io/specification/2026-07-28/server/tools"}, "date": "2027-01-01", "module": "MCP"}

## Connect a decision loop to a narrow MCP capability

A tutor needs definitions from an approved glossary. The agent chooses when a definition is needed. The host chooses which server it can contact and which parts of the result will become observations. The distinction matters because a server can advertise many tools that are unrelated to this tutoring session.

An adapter translates the model's action into a known tool name and a validated argument object. A second translation converts the response into a small observation that the next decision can consume. Keep transport details, credentials and the unfiltered tool list outside the decision context. A model proposing a syntactically valid action has expressed intent. The host must still check that intent against the current task.

## Decide what counts as success

A successful RPC can report that a term is absent. Treat this as a meaningful observation so the agent can ask for clarification or return an explicit gap. Blind retries of an absent term consume the budget without changing the evidence. Record the requested term alongside the definition so a later step cannot confuse the evidence for two similar terms.

```dot
"question" -> "decision"
"decision" -> "host checks" [label="lookup"]
"host checks" -> "MCP glossary"
"MCP glossary" -> "observation" -> "decision"
"decision" -> "answer or gap" [label="finish"]
```

## Worked example

The tutor recognizes two requested terms. A deterministic policy chooses the next missing one, making policy changes testable without a live model. One term is absent from the glossary. The exercise also injects an invalid proposal directly at the adapter boundary and tests a budget that expires before both terms are resolved.

## Implementation

Install the required packages in a virtual environment with `python -m pip install mcp==2.4.1`.

Save as `mcp-agent.py` and run `python mcp-agent.py` with Python 3.11 or newer.

```python
# dependency mcp==2.4.1
# environment mcp
import asyncio
from mcp import Client
from mcp.server import MCPServer

server = MCPServer("Glossary")
terms = {"TTL": "time to live", "LRU": "least recently used"}

@server.tool()
def define(term: str) -> str:
    """Look up one public acronym."""
    return terms.get(term, "unknown")

async def observe(client, action, wanted):
    name, term = action
    if name != "define" or term not in wanted:
        raise PermissionError("outside lesson")
    r = await client.call_tool(name, {"term": term})
    if r.is_error:
        raise RuntimeError("lookup failed")
    value = r.structured_content["result"]
    if type(value) is not str or not 1 <= len(value) <= 80:
        raise ValueError("invalid definition")
    return value

async def teach(client, wanted, budget):
    seen = {}
    for _ in range(budget):
        missing = [k for k in wanted if k not in seen]
        if not missing:
            break
        action = ("define", missing[0])
        seen[action[1]] = await observe(client, action, wanted)
    return [(k, seen.get(k, "pending")) for k in wanted]

async def main():
    async with Client(server) as c:
        assert "define" in {x.name for x in (await c.list_tools()).tools}
        wanted = ["TTL", "FIFO"]
        full = await teach(c, wanted, 2)
        short = await teach(c, wanted, 1)
        assert full[-1][1] == "unknown" and short[-1][1] == "pending"
        print(full, short)
        try:
            await observe(c, ("edit", "TTL"), wanted)
        except PermissionError as e:
            print(e)
        else:
            raise AssertionError()

asyncio.run(main())
```

```text
[('TTL', 'time to live'), ('FIFO', 'unknown')] [('TTL', 'time to live'), ('FIFO', 'pending')]
outside lesson
```

## Reading the result

Unknown records a completed read. Pending records unfinished work. Conflating them would let a constrained run claim the catalogue lacks information it never checked. A real model could propose either a lookup or a final response. Independently check its response against the stored observations and refuse unsupported expansions.

The policy scans the input at each step, which can become quadratic. A queue of unique pending terms and a membership set provide linear scheduling for a long glossary. The tool count still matters because each request introduces a separate opportunity for failure.

## Interview questions

### Why keep the client open across decisions?

One managed lifetime simplifies cleanup and can reuse transport resources. Logical user state remains explicit in the host.

### What if the service exposes another definition tool?

Require a reviewed mapping from the configured service and capability to the local action. A similar name alone does not establish equivalence.

### How would you test the policy independently?

Feed recorded observations into the decision function and assert its next proposal. Separately test the adapter against the actual tool contract.

## Revision

Bind actions to an approved service and preserve the difference between absent evidence, failed execution and unfinished work.
