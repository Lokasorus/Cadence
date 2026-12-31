{"id": "hld-secure-api", "p": "system", "g": "Production", "title": "Secure APIs", "level": "Intermediate", "tags": ["Define the smallest permitted update to a resource", "Production"], "prerequisites": "HTTP methods, access decisions and versioned updates", "related": ["hld-auth", "hld-rate"], "sources": {"OWASP · REST Security": "https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html", "OWASP · Authorization": "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html", "IETF · RFC 9110": "https://www.rfc-editor.org/rfc/rfc9110.html"}, "date": "2027-01-01"}

## Define the smallest permitted update to a resource

A profile editor lets students change a display name. The same database row stores an institutional role, a tenant and an approval flag. Passing the entire incoming document into a generic update function couples the public interface to every column that might be added later. A secure API defines exactly which action is allowed, on which object and on which fields.

Authentication determines the caller. Object authorization limits which records the caller can address. Field authorization limits the fields the caller may view or modify. Validation constrains the representation of permitted values. Concurrency control prevents a stale edit from replacing a later one. Each decision answers a different question and should be independently testable.

```dot
"Profile form" -> "Generic row update"
"Generic row update" -> "Display name"
"Generic row update" -> "Institutional fields"
```

## Translate an explicit HTTP contract into a guarded write

Require HTTPS and authenticate at the boundary. `GET /profiles/{id}` returns a minimal view and a strong entity tag for its representation. `PATCH /profiles/{id}` accepts a supported JSON media type, a bounded body and a matching If-Match precondition. Reject unrecognized fields. Derive subject and tenant from verified context. Cookie-based browser requests also require protections against unintended cross-site changes.

Store `profile(id,tenant,owner,name,role,version)`. The update predicate includes the target, current authority and expected version. Return only the public fields after success. A stale editor can fetch the new version and reconcile its draft. Authorization failures should not reveal private object details. Record a sanitized decision and correlation ID for support. The example uses a version integer after the HTTP layer has parsed a tag.

```dot
"Authenticated request" -> "Bound and validate body"
"Bound and validate body" -> "Owner and tenant"
"Owner and tenant" -> "Compare version"
"Compare version" -> "Write name only"
"Write name only" -> "Minimal response"
```

## Worked example

Suppose a peak of 2,500 updates/s with a 2 KB body limit. Accepted application bodies account for at most 5 MB/s at that rate. A 120-byte audit record at 100 successful edits/s average adds about 1.04 GB/day. Bound request bodies before buffering and define retention for audit data.

Two browser tabs load version 3. The first saves Mira at version 4. The second submits an older draft against version 3. It needs a conflict response. This program executes the policy and transactional write in a local database. Transport, authentication and request-size checks happen outside this component.

## Implementation

Save as `hld-secure-api.py` and run `python hld-secure-api.py` with Python 3.11 or newer.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE profile(id INTEGER PRIMARY KEY,tenant TEXT,owner TEXT,
                     name TEXT,role TEXT,version INTEGER);
INSERT INTO profile VALUES(7,'N','a','M','student',3);
""")

def update(principal, target, expected, body):
    if principal is None:
        return 401, None
    if not isinstance(body, dict) or set(body) != {"name"}:
        return 400, None
    name = body["name"]
    if not isinstance(name, str) or not 1 <= len(name.strip()) <= 50:
        return 400, None
    tenant, user = principal
    with db:
        db.execute("BEGIN IMMEDIATE")
        result = db.execute("""UPDATE profile SET name=?,version=version+1
            WHERE id=? AND tenant=? AND owner=? AND version=?
            RETURNING name,version""",
            (name.strip(), target, tenant, user, expected)).fetchone()
        if result:
            return 200, result
        visible = db.execute("""SELECT 1 FROM profile
            WHERE id=? AND tenant=? AND owner=?""", (target, tenant, user)).fetchone()
        return (412 if visible else 404), None

me = ("N", "a")
print(update(me, 7, 3, {"name": "Mira"}))
print(update(me, 7, 3, {"name": "Old draft"}))
print(update(("S", "a"), 7, 4, {"name": "Other"}))
print(update(me, 7, 4, {"name": "M", "role": "staff"}))
assert db.execute("SELECT name,role,version FROM profile").fetchone() == (
    "Mira", "student", 4)
```

```text
(200, ('Mira', 4))
(412, None)
(404, None)
(400, None)
```

## Reading the result

Only one write changes data. The old draft receives 412 because its precondition failed. The other tenant receives the same result as an absent object. Extra fields fail validation. The update performs an indexed row lookup and bounded string work. SQLite serializes writers here. A multi-service policy needs an explicit plan for concurrent role changes.

Track denial categories, validation errors, stale preconditions and server failures separately. Never include private request bodies or session values in ordinary logs. Schema generation can reduce drift if the exposed contract is reviewed independently from storage. A dedicated command endpoint can be clearer for a consequential transition such as grade publication.

## Interview questions

### Why check the tenant when subject names are unique locally?

Names or account numbers may be reused across organizations. The tenant is part of the authorization boundary and must participate in the lookup.

### Does a version check grant permission?

It establishes that a representation still matches the editor's expectation. A matching version says nothing about authority to change it.

### Why return a narrow response after a successful write?

Serialization can disclose fields the caller is never allowed to read. Define the response schema separately from both input and database shapes.

## Revision

Constrain action, object, fields and version. Use guarded updates and minimal responses, then verify rejected requests leave durable state unchanged.
