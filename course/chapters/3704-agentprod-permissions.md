{"id": "agentprod-permissions", "p": "ai", "g": "Agentic AI", "title": "Permission boundaries", "level": "Advanced", "tags": ["Enforce permission boundaries at the resource", "Production"], "prerequisites": "Resource ownership and service identities", "related": ["tool-permissions", "multi-delegation", "mcp-authorization"], "sources": {"OWASP · Authorization guidance": "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html", "OpenAI · Safety for agent workflows": "https://platform.openai.com/docs/guides/agent-builder-safety", "MCP · Security best practices, July 2026": "https://modelcontextprotocol.io/specification/2026-07-28/basic/security_best_practices"}, "date": "2027-01-01", "module": "Production"}

## Enforce permission boundaries at the resource

A study planner can read the current user's timetable and write drafts for that user. Its backend service account may technically reach every timetable in the school. A model-generated operation must be evaluated under the active user's delegated authority as well as the service's own privileges. Otherwise the service can accidentally exercise a broader privilege on the caller's behalf.

Represent a decision in terms of a principal, action, object and context. Resolve the principal from an authenticated session and look up the object using trusted storage. A workspace ID supplied by the planner does not establish membership. Derive the object's actual workspace from its record before checking permissions.

## Recheck at execution

A decision can become stale during a long planning run. The learner may leave a course, an administrator may revoke a role or an object may move to another owner. Inspect current rights where the effect takes place. A cached tool list is useful for planning and insufficient for enforcement.

Use narrow action names. Reading a schedule, editing a draft and publishing a schedule have different consequences. A worker with draft permission should have no route to publication through a generic update operation.

```dot
"verified session" -> "resource gateway"
"object record" -> "resource gateway"
"worker scope" -> "resource gateway"
"resource gateway" -> "recheck membership"
"recheck membership" -> "read or draft"
"recheck membership" -> "deny"
```

## Worked example

A gateway receives a session principal and a permitted worker scope from its trusted runtime. The agent supplies only an object key, an operation and optional draft text. Two users belong to the same course but each owns a separate schedule. We then revoke membership after an initial successful read.

## Implementation

Save as `agentprod-permissions.py` and run `python agentprod-permissions.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Session:
    user: str
    course: str
    scope: frozenset

members = {"math":{"Ira","Sam"}, "art":{"Ira"}}
objects = {1:("math","Ira","Monday"), 2:("math","Sam","Tuesday"),
           3:("art","Ira","Friday")}
drafts = {}

def execute(session, key, action, text=None):
    row = objects.get(key)
    if not row or action not in session.scope:
        raise PermissionError("denied")
    course, owner, day = row
    if (session.course != course or session.user != owner
            or session.user not in members.get(course, set())):
        raise PermissionError("denied")
    if action == "read":
        return day
    if action == "draft" and type(text) is str and 1 <= len(text) <= 80:
        drafts[key] = text
        return "saved draft"
    raise PermissionError("denied")

s = Session("Ira", "math", frozenset({"read","draft"}))
print(execute(s, 1, "read"))
print(execute(s, 1, "draft", "Review at noon"))
denied = 0
for key, action in [(2,"read"), (3,"read"), (1,"publish"), (99,"read")]:
    try:
        execute(s, key, action)
    except PermissionError:
        denied += 1
members["math"].remove("Ira")
try:
    execute(s, 1, "read")
except PermissionError:
    denied += 1
assert denied == 5 and drafts == {1:"Review at noon"}
print("denied", denied)
```

```text
Monday
saved draft
denied 5
```

## Reading the result

Reading and drafting for object 1 succeed. Same-course membership alone cannot authorize object 2. Common ownership alone cannot authorize the different course in object 3. The final read fails despite reusing the original session because the membership lookup sees current state.

The fixture is single-threaded and assumes a trusted session constructor. Production writes need atomic authorization and mutation or an equivalent validated revision check at commit. Avoid exposing internal denial details to unauthorized callers while preserving bounded audit records for operators.

## Interview questions

### Why use the same outward error for missing and forbidden records?

A caller without access generally has no need to distinguish them. Consistent responses reduce incidental disclosure about the catalogue.

### What if a support agent needs temporary access?

Define a separate reviewed role with purpose, scope, expiry and logging. Reusing the owner's identity would lose accountability.

### Can prompt instructions enforce this policy?

Instructions help the planner avoid proposing invalid work. The resource gateway remains responsible for checking every actual request.

## Revision

Use trusted identity and resource metadata, require all applicable grants and recheck current rights at the effect boundary.
