{"id": "mcp-prompts", "p": "ai", "g": "Agentic AI", "title": "Prompts", "level": "Intermediate", "tags": ["Offer a reusable study prompt without triggering generation", "MCP"], "prerequisites": "Message roles, user input and template arguments", "related": ["mcp-resources", "prompt-templates", "mcp-hosts"], "sources": {"MCP · Prompts, July 2026": "https://modelcontextprotocol.io/specification/2026-07-28/server/prompts", "MCP Python SDK · Servers and clients": "https://modelcontextprotocol.github.io/python-sdk/", "MCP · Server concepts": "https://modelcontextprotocol.io/docs/learn/server-concepts"}, "date": "2027-01-01", "module": "MCP"}

## Offer a reusable study prompt without triggering generation

A tutor offers a menu item called “Review this lesson”. Selecting it should prepare a useful request that mentions the topic, level and desired format. The learner may want to inspect or edit that request before sending it. MCP prompts provide a way for a connected server to supply a reusable message template.

Prompt discovery exposes a name, description and arguments. A client can request the template with specific argument values and receive messages suitable for a conversation. The host then decides how to present them. Retrieving a prompt can be tested without a language model because the observable result is the message sequence itself.

## Design a narrow template

A broad free-form parameter can make two requests hard to reproduce. Choose small option sets for teaching level or output format when the product already knows those choices. Validate required inputs and supply a documented default for optional arguments. The server may render a concise instruction using canonical lesson titles from an approved catalog.

Keep a prompt's provenance visible. A server-supplied message can contain instructions that are inappropriate for a particular application. The host should preserve message roles, let the user inspect relevant content and keep permissions under its own control. A prompt asking to perform an action does not grant the authority to perform it.

```dot
"Learner chooses review" -> "List prompt arguments"
"List prompt arguments" -> "Select topic and style"
"Select topic and style" -> "Get prepared messages"
"Get prepared messages" -> "Host preview"
"Host preview" -> "Edit, submit or cancel"
```

## Worked example

Expose a template that accepts a topic identifier and an optional style. Use a short worked example as the default. Request the template twice and compare the resulting message text. Inspect the required flag for each argument so the host can build the correct form.

## Implementation

Install the required packages in a virtual environment with `python -m pip install mcp==2.4.1`.

Save as `mcp-prompts.py` and run `python mcp-prompts.py` with Python 3.11 or newer.

```python
# dependency mcp==2.4.1
# environment mcp
import asyncio
from mcp import Client
from mcp.server import MCPServer

server = MCPServer("Templates")
titles = {"q": "queues", "t": "trees"}
formats = {"example": "give one worked example", "compare": "compare two approaches"}

@server.prompt()
def review(topic: str, style: str = "example") -> str:
    """Prepare a short lesson review using a catalog ID and a style."""
    if topic not in titles or style not in formats:
        raise ValueError("choose a supported topic and style")
    return f"Explain {titles[topic]} and {formats[style]}."

async def main():
    async with Client(server) as client:
        prompts = (await client.list_prompts()).prompts
        spec = next(p for p in prompts if p.name == "review")
        required = {a.name: bool(a.required) for a in spec.arguments}
        print(required)
        assert required == {"topic": True, "style": False}
        previews = []
        for args in [{"topic": "q"}, {"topic": "q", "style": "compare"}]:
            response = await client.get_prompt(spec.name, args)
            msg = response.messages[0]
            assert msg.role == "user" and msg.content.type == "text"
            previews.append(msg.content.text)
            print(msg.content.text)
        assert previews[0] != previews[1]
        assert not (await client.list_tools()).tools

asyncio.run(main())
```

```text
{'topic': True, 'style': False}
Explain queues and give one worked example.
Explain queues and compare two approaches.
```

## Reading the result

The first request uses the default style. The second chooses comparison while keeping the topic fixed. Both responses contain a user-role text message. The final assertion establishes that the server has registered no tools. The returned sentences are instructions that the host could later submit to a model.

A prompt may contain several messages or other supported content forms. Check the full response in a general client and preserve any source identity that the application needs. Keep explicit version information for prompt releases when the wording affects evaluation or reproducibility. A cached preview can become stale when a server changes the template.

## Evaluate the template separately

Test required arguments, defaults, unsupported options and exact control of message roles. A second evaluation can measure whether the resulting model answers help learners. Stable template tests catch unintentional wording changes. They cannot establish teaching quality on their own.

## Interview questions

### Why use a prompt instead of a tool returning an explanation?

A prompt lets the learner and host control the next generation step. A tool producing a completed explanation would have a different execution and cost contract.

### Can a prompt force a host to submit messages to a model?

The host decides whether and how to use the result. A preview can be edited or discarded without performing inference.

### What should happen to an unsupported option?

Return a controlled error and let the learner choose among supported values. Silently substituting another style can change the requested task.

## Revision

Discover template arguments, check required fields and preserve returned roles. Keep prompt preparation, user review and model invocation distinct.
