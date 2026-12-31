{"id": "hld-sessions", "p": "system", "g": "Production", "title": "Sessions", "level": "Intermediate", "tags": ["Make sign-out and privilege changes observable at the server", "Production"], "prerequisites": "HTTPS cookies, server storage and authentication", "related": ["hld-auth", "hld-jwt"], "sources": {"OWASP · Session Management": "https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html", "OWASP · Authentication": "https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html"}, "date": "2027-01-01"}

## Make sign-out and privilege changes observable at the server

A student signs into a shared library computer. Closing a page and signing out have different consequences. The browser may keep state across restarts, and a second application node may still recognize a session after the first node removes its local copy. A session design needs an authoritative answer to whether a request remains authenticated.

An opaque session identifier is a random handle. The browser sends it to the application over HTTPS while the server resolves account identity, creation time, recent activity and current privileges. Use a host-only cookie with Secure, HttpOnly, an appropriate SameSite setting and a narrow lifetime. A host-prefixed cookie requires a root path and no Domain attribute. Protect state-changing requests against cross-site submission according to the application's browser flow.

```dot
"Browser signs out" -> "Node A clears memory"
"Next request" -> "Node B has old session"
"Node B has old session" -> "Inconsistent sign-out"
```

## Give the session a lifecycle

After successful authentication, `POST /session` issues a fresh handle and invalidates any earlier pre-login state. Store `session(handleDigest,subject,created,lastUsed,role)` in an authoritative shared store. A lookup compares the current time with an idle limit and an absolute limit. Activity can extend the idle window. It must never push the absolute deadline forward.

For a sensitive privilege change, require appropriate fresh verification and rotate the handle. `DELETE /session` removes server state and expires the browser cookie. `GET /me` consults the same authority. Serialize lookup, expiry and refresh so an in-flight touch cannot recreate a deleted record. Never use a blind write to restore a missing session. A request already authorized before logout may need another check before committing a sensitive action.

```dot
"Sign in" -> "Issue fresh handle"
"Issue fresh handle" -> "Shared session store"
"Request" -> "Check deadlines"
"Check deadlines" -> "Touch existing row"
"Check deadlines" -> "Expire"
"Sign out" -> "Revoke at store"
```

## Worked example

At 200,000 active sessions and 400 bytes of state each, raw storage is 80 MB before indexing and replication. At 5,000 requests/s a 500-byte lookup exchange consumes 2.5 MB/s. Updating the last-used time on every request can add another 5,000 writes/s. Coalescing touches reduces writes but shifts the effective idle boundary. Document and test the resulting precision.

This in-memory store demonstrates one serialized authority and explicit seconds. Random handles stay inside the process. The fixture uses short deadlines to exercise both expiry rules and a privilege transition without printing any session material.

## Implementation

Save as `hld-sessions.py` and run `python hld-sessions.py` with Python 3.11 or newer.

```python
import hashlib
import secrets

class Store:
    def __init__(self):
        self.rows = {}

    def key(self, handle):
        return hashlib.sha256(handle.encode("ascii")).digest()

    def start(self, user, now):
        handle = secrets.token_urlsafe(32)
        self.rows[self.key(handle)] = (user, "reader", now, now)
        return handle

    def lookup(self, handle, now):
        key = self.key(handle)
        row = self.rows.get(key)
        if row is None:
            return None
        user, role, born, last = row
        if now - last >= 5 or now - born >= 12:
            del self.rows[key]
            return None
        self.rows[key] = (user, role, born, now)
        return user, role

    def after_verified_upgrade(self, handle, now):
        if self.lookup(handle, now) is None:
            raise ValueError("expired")
        user, _, born, _ = self.rows.pop(self.key(handle))
        new = secrets.token_urlsafe(32)
        self.rows[self.key(new)] = (user, "editor", born, now)
        return new

    def logout(self, handle):
        self.rows.pop(self.key(handle), None)

s = Store()
old = s.start("A", 0)
new = s.after_verified_upgrade(old, 3)
print("rotation", s.lookup(old, 4), s.lookup(new, 4))
assert s.lookup(new, 8) == ("A", "editor")
print("absolute", s.lookup(new, 12))
idle = s.start("B", 0)
print("idle", s.lookup(idle, 5))
active = s.start("C", 20)
s.logout(active)
s.logout(active)
assert s.lookup(active, 21) is None
print("signed out")
```

```text
rotation None ('A', 'editor')
absolute None
idle None
signed out
```

## Reading the result

Rotation invalidates the earlier handle and preserves the original creation time. At time 12 the upgraded session reaches its absolute deadline despite recent activity. B reaches the idle deadline exactly. Repeated logout is harmless. Expected dictionary work is constant per operation and storage grows with retained sessions. A production store should also remove abandoned expired rows asynchronously.

Monitor session issuance, expiry, revocation lag and store errors without logging handles. Use a trusted time source for cross-node comparisons and protect stored state. If the authority is unavailable, require a safe unavailable outcome for protected actions. Short-lived signed tokens reduce lookup traffic but require a separate plan for immediate revocation.

## Interview questions

### Why rotate an identifier on privilege change?

A handle associated with a lower privilege should never silently become a handle for more powerful operations. The new context gets a fresh identity.

### Does clearing the cookie complete logout?

It clears that browser's reference. Server-side invalidation establishes the application's revocation decision for future requests.

### How can a cache weaken global sign-out?

A positive cached entry may remain acceptable after the authoritative row is deleted. Bound that interval explicitly or check the authoritative session version before protected work.

## Revision

Use fresh opaque handles, both idle and absolute deadlines, server-side revocation and atomic transitions. Keep raw handles out of telemetry.
