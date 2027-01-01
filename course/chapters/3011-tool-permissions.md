{"id": "tool-permissions", "p": "ai", "g": "Agentic AI", "title": "Permissions", "level": "Intermediate", "tags": ["Enforce permissions at the point of use", "Tools"], "prerequisites": "Access control, application context and tool registries", "related": ["agent-autonomy", "tool-execution", "ai-privacy"], "sources": {"OWASP · Authorization guidance": "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html", "OpenAI Agents SDK · Guardrails": "https://openai.github.io/openai-agents-python/guardrails/", "LangChain · Tools": "https://docs.langchain.com/oss/python/langchain/tools"}, "date": "2027-01-01", "module": "Tools"}

## Enforce permissions at the point of use

A learner shares a notebook with a study group. A group member may read a lesson annotation and propose a correction, while only the owner can save changes. The model knows how to call both operations. Availability in a tool catalog and authority over a particular resource are separate facts.

Represent an access decision using a principal, operation, resource and current context. The host obtains the principal from its trusted session. The resource store provides ownership and sharing information. The requested operation and resource identifier come from the tool proposal. Evaluate the full combination before reading content or applying a change.

## Narrow broad grants

A session may restrict an assistant to reading even when the signed-in person owns the notebook. The effective permission should satisfy both the user's current resource rights and the authority delegated to this run. A resource-level role can narrow a general grant further. An unknown operation has no matching permission and should stop.

Filtering tool descriptions helps the model avoid proposing unavailable actions. It cannot replace an execution check. Permissions may change after the descriptions were assembled or while a run is waiting for a person to respond. Check again when accessing the resource, including on a retry.

```dot
"Host identity" -> "Check delegated action"
"Tool proposal" -> "Check delegated action"
"Check delegated action" -> "Current notebook rights"
"Current notebook rights" -> "Permitted operation"
"Current notebook rights" -> "Generic refusal"
```

## Worked example

A notebook has an owner and one reader. Grant the owner a read-only session first, then a session that allows edits. Remove the group member's access between two reads. Verify that denied writes do not change the saved text and that unavailable resources produce the same outward status.

## Implementation

Save as `tool-permissions.py` and run `python tool-permissions.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Session:
    user: str
    delegated: frozenset

@dataclass
class Notebook:
    owner: str
    readers: set
    text: str

store = {"n1": Notebook("Mira", {"Dev"}, "Revise trees")}

def handle(ctx, operation, key, text=None):
    if operation not in {"read", "edit"} or operation not in ctx.delegated:
        return "unavailable"
    book = store.get(key)
    if book is None:
        return "unavailable"
    owner = ctx.user == book.owner
    if operation == "read" and (owner or ctx.user in book.readers):
        return book.text
    if operation == "edit" and owner:
        if not isinstance(text, str) or not 1 <= len(text.strip()) <= 100:
            return "invalid draft"
        book.text = text.strip()
        return "saved"
    return "unavailable"

read = frozenset({"read"})
both = read | {"edit"}
guest = Session("Dev", both)
limited = Session("Mira", read)
owner = Session("Mira", both)
print(handle(guest, "read", "n1"))
print(handle(guest, "edit", "n1", "new"))
print(handle(limited, "edit", "n1", "new"))
assert store["n1"].text == "Revise trees"
print(handle(owner, "edit", "n1", "Revise graphs"))
store["n1"].readers.clear()
print(handle(guest, "read", "n1"))
assert handle(guest, "read", "n1") == handle(guest, "read", "absent")
assert handle(owner, "read", "n1") == "Revise graphs"
```

```text
Revise trees
unavailable
unavailable
saved
unavailable
```

## Reading the result

The member's delegated set contains edit, but the notebook grants the member only read access. The owner has resource-level edit rights, but the first owner session delegates only read. Both attempts fail. The second owner session satisfies both requirements. The later group read reflects the removal of access even though the session object has not changed.

The local implementation executes without concurrent writers. In a shared service, use the storage layer's permission checks or a transaction that keeps the authorization decision consistent with the protected operation. Include access constraints when searching collections and when serving cached answers. A previously visible record may have become private.

## Test the permission matrix

Create cases for different identities, roles, operations and resources. Include revocation during a run, suspended access and empty delegation. For denied requests check both the outward response and the absence of side effects. Log a controlled reason and operation class without copying private content into routine telemetry.

## Interview questions

### Why check delegation when the user owns the resource?

The user may want the assistant to inspect a notebook without changing it. Session scope preserves that narrower intent.

### Is human approval enough to skip authorization?

Approval confirms a specific proposed action. The approver must still have current authority over the resource, and that authority can change before execution.

### What if the agent delegates a task to another worker?

Give the worker only the permissions needed for its assigned step. The receiving service should independently validate the applicable identity and resource scope.

## Revision

Combine trusted identity, delegated scope and current resource permissions. Recheck at execution, deny unrecognized actions and verify that rejected operations leave state unchanged.
