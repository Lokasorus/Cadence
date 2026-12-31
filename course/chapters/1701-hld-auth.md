{"id": "hld-auth", "p": "system", "g": "Production", "title": "Authentication and authorization", "level": "Intermediate", "tags": ["Check both the caller and the requested action", "Production"], "prerequisites": "HTTP, principals, database keys and transactions", "related": ["hld-gateway", "hld-transactions"], "sources": {"OWASP · Authentication": "https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html", "OWASP · Authorization": "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html", "OWASP · REST Security": "https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html"}, "date": "2027-01-01"}

## Check both the caller and the requested action

An instructor signs in to a grading portal and sees two courses. She may publish marks for one course and only review drafts for the other. The identity provider can establish which account signed in. It cannot infer from that alone whether this particular draft belongs to a course she can publish.

Authentication establishes a principal, such as a user or a service, at a specified level of assurance. Authorization evaluates whether that principal may perform an action on a resource under current conditions. A role groups permissions. A relationship connects a principal to a particular resource. An attribute supplies context such as tenant, approval stage or recent verification. Most practical decisions need more than a role name.

```dot
"Signed in instructor" -> "Global instructor role"
"Global instructor role" -> "Course A"
"Global instructor role" -> "Course B"
"Course B" -> "Review only rule missing"
```

## Locate the decision at the protected operation

A trusted authentication layer validates a session and supplies a verified internal subject. The browser supplies a grade ID and requested action. The server resolves `grade(id,tenant,course,status)` and `assignment(subject,tenant,course,role)`. A policy permits reading for a reviewer or publisher assigned to that exact course. A publisher may transition a draft to published. All unlisted operations are denied.

`GET /grades/{id}` must restrict both the row and the response fields. `POST /grades/{id}/publish` needs a fresh decision when applying the change. Combining membership, status and the write in one statement eliminates a separate check-then-write interval in this example. Define stronger serialization rules if revocation and publication must have a strict ordering. Apply equivalent checks to exports, background tasks and alternate clients.

```dot
"Verified subject" -> "Policy evaluation"
"Grade and course" -> "Policy evaluation"
"Current assignment" -> "Policy evaluation"
"Policy evaluation" -> "Scoped operation" [label="allowed"]
"Policy evaluation" -> "No change" [label="denied"]
```

## Worked example

Assume 3,000 protected actions/s at peak. A remote policy check with a 400-byte request and 100-byte response adds 1.5 MB/s of payload and another dependency to the critical path. A million 100-byte assignment records take 100 MB before indexes. Caching every positive decision for ten minutes can delay revocation for nearly that long. A local indexed check is attractive when policy data and protected rows already share a database.

This runnable component starts after authentication. The supplied principal represents a trusted server fixture. It is never read from an arbitrary request field. The example concentrates on policy enforcement and uses invented grades without personal information.

## Implementation

Save as `hld-auth.py` and run `python hld-auth.py` with Python 3.11 or newer.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE grade(id INTEGER PRIMARY KEY, tenant TEXT, course TEXT, status TEXT);
CREATE TABLE assignment(subject TEXT, tenant TEXT, course TEXT, role TEXT,
 PRIMARY KEY(subject,tenant,course));
INSERT INTO grade VALUES(1,'north','OS','draft'),(2,'north','DB','draft'),
                        (3,'south','OS','draft');
INSERT INTO assignment VALUES('u7','north','OS','publisher'),
                             ('u7','north','DB','reviewer');
""")

def publish(principal, grade):
    if principal is None:
        return "sign in"
    with db:
        result = db.execute("""UPDATE grade SET status='published'
          WHERE id=? AND status='draft' AND EXISTS (
            SELECT 1 FROM assignment AS a WHERE a.subject=?
            AND a.tenant=grade.tenant AND a.course=grade.course
            AND a.role='publisher')""", (grade, principal))
        return "published" if result.rowcount else "no change"

for actor, target in [(None, 1), ("u7", 2), ("u7", 3), ("u7", 1), ("u7", 1)]:
    print(publish(actor, target))
rows = db.execute("SELECT id FROM grade WHERE status='published'").fetchall()
assert rows == [(1,)]
```

```text
sign in
no change
no change
published
no change
```

## Reading the result

The unauthenticated request never reaches SQL. The reviewer cannot publish DB. A similarly named course in another tenant is outside the assignment. Only one transition succeeds because the predicate also requires draft status. The generic no-change result avoids disclosing private row existence. A real API can return more detail to a caller already authorized to inspect that record.

Both lookups use indexed keys with roughly logarithmic search cost. Log decisions with a protected subject reference, policy version and outcome. Keep grade contents and authentication material out of operational logs. Test a matrix of subjects, tenants, actions and workflow states. A central policy service helps standardize rules across independent stores but must define consistent failure behavior and a revocation budget.

## Interview questions

### Why still check authorization after a successful sign-in?

Identity does not establish current assignment, resource ownership or workflow eligibility. A valid account may have only review permission.

### Should the user interface hide the Publish button?

Hiding unavailable actions improves usability. Every server entry point must independently enforce the rule because clients can be stale or differ in capabilities.

### How would you support immediate removal of a publisher?

Update the authoritative assignment, invalidate cached decisions and ensure future writes consult that authority. Specify how in-flight operations are ordered against the removal and preserve an audit trail.

## Revision

Authenticate the subject, resolve the resource and apply a narrowly scoped decision at the operation. Include tenant, relationship and current state in tests.
