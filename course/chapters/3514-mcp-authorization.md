{"id": "mcp-authorization", "p": "ai", "g": "Agentic AI", "title": "Authorization", "level": "Advanced", "tags": ["Apply delegated scope and current resource rights together", "MCP"], "prerequisites": "Authenticated principals, access scopes and MCP tools", "related": ["mcp-authentication", "mcp-hosts", "tool-permissions"], "sources": {"MCP · Authorization, July 2026": "https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization", "IETF · RFC8707": "https://www.rfc-editor.org/rfc/rfc8707.html", "IETF RFC 9728 · OAuth protected resource metadata": "https://datatracker.ietf.org/doc/html/rfc9728", "MCP · Security best practices, July 2026": "https://modelcontextprotocol.io/specification/2026-07-28/basic/security_best_practices"}, "date": "2027-01-01", "module": "MCP"}

## Apply delegated scope and current resource rights together

An authenticated student can read their own study journal. A connected tutoring client has been granted permission to list titles only. A request to read a complete entry is outside that delegation even though the learner owns the journal. The resource server must enforce both the account's rights and the authority granted to the client.

For protected HTTP integrations, OAuth provides a way to delegate limited access. Protected resource metadata can help clients identify the relevant authorization servers. A client requests access for the intended resource, and the service validates credentials for that resource. A valid grant still needs to be interpreted against the requested operation, object and current membership.

## Use the intersection of permissions

Map each operation to the narrowest suitable scope. A user with a read grant cannot amend a note. A token with a broad write grant cannot make the user the owner of someone else's note. The organization or workspace boundary matters even when two records have the same short ID.

Treat a request for more access as a separate user decision. If a client only needs a title, avoid requesting edit rights for convenience. When another downstream API is involved, use the appropriate credential and delegation mechanism for that service. A token intended for the MCP server should not simply be forwarded to an unrelated API.

```dot
"Validated credential" -> "Operation scope"
"Operation scope" -> "Workspace match"
"Workspace match" -> "Current object rights"
"Current object rights" -> "Return permitted fields"
"Current object rights" -> "Refuse access"
```

## Worked example

Assume a trusted adapter has already validated the token. Its output is a principal, workspace and set of granted scopes. Implement a read-only capability that can return either a title or a full entry. Simulate scope changes, a shared entry and revoked membership. Denied requests should return no journal text.

## Implementation

Save as `mcp-authorization.py` and run `python mcp-authorization.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Grant:
    actor: str
    space: str
    scopes: frozenset

@dataclass
class Entry:
    owner: str
    readers: set
    title: str
    text: str

entries = {("course", "n1"): Entry("A", {"B"}, "Queues", "Review FIFO"),
           ("other", "n1"): Entry("C", set(), "Trees", "Review depth")}
required = {"title": "entry:title", "body": "entry:read"}

def lookup(grant, operation, key):
    if grant is None:
        return "authentication required"
    if operation not in required or required[operation] not in grant.scopes:
        return "insufficient scope"
    entry = entries.get((grant.space, key))
    if not entry or (entry.owner != grant.actor and grant.actor not in entry.readers):
        return "unavailable"
    return entry.title if operation == "title" else entry.text

limited = Grant("A", "course", frozenset({"entry:title"}))
shared = Grant("B", "course", frozenset({"entry:read"}))
print(lookup(limited, "title", "n1"))
print(lookup(limited, "body", "n1"))
print(lookup(shared, "body", "n1"))
entries["course", "n1"].readers.remove("B")
print(lookup(shared, "body", "n1"))
assert lookup(shared, "body", "n1") == lookup(shared, "body", "missing")
assert lookup(None, "title", "n1") == "authentication required"
assert lookup(limited, "delete", "n1") == "insufficient scope"
```

```text
Queues
insufficient scope
Review FIFO
unavailable
```

## Reading the result

The title-only grant returns Queues but cannot read the body. The second principal initially has the requested scope and current sharing rights, so the body is available. Once the owner removes that reader the same grant no longer suffices. The other workspace's entry never becomes a candidate, even though the local identifier matches.

The program returns policy outcomes rather than HTTP responses. A real HTTP adapter handles authentication challenges, insufficient scope and application-level resource visibility according to the relevant specifications. The principal and scope fields must come from trusted validation. A tool call cannot supply its own effective identity.

## Check every path to the same data

Apply the policy to list operations, search snippets, resource reads, cached results and exports. A service that protects a full document but returns its contents in a preview has an inconsistent policy. Recheck current rights when a long-running operation resumes. Record decisions with a minimal resource identifier and outcome, excluding document text.

## Interview questions

### Why does a title permission need its own scope?

Titles can reveal information and may be sufficient for a selection screen. A smaller scope lets a person authorize discovery without authorizing the full body.

### Should an agent retry a denied operation automatically?

Repeating the same request under unchanged authority cannot solve a permission problem. Explain what is missing or offer a route that fits the current delegation.

### How does revocation affect cached content?

An earlier successful read may no longer be valid. Invalidate affected entries or check current authorization before returning a cached record.

## Revision

Authenticate first, then combine the operation grant, workspace and current resource rights. Check every access path and keep downstream credentials scoped to their intended services.
