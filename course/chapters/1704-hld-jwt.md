{"id": "hld-jwt", "p": "system", "g": "Production", "title": "JWT", "level": "Intermediate", "tags": ["Validate a signed claim before authorizing an API operation", "Production"], "prerequisites": "Authorization, JSON and trust boundaries", "related": ["hld-auth", "hld-oidc"], "sources": {"IETF · RFC8725": "https://www.rfc-editor.org/rfc/rfc8725.html", "IETF · RFC7519": "https://www.rfc-editor.org/rfc/rfc7519.html", "PyJWT · Usage examples": "https://pyjwt.readthedocs.io/en/stable/usage.html", "OWASP · REST Security": "https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html"}, "date": "2027-01-01"}

## Validate a signed claim before authorizing an API operation

A report service receives access tokens from a trusted identity service. Each report request should avoid a synchronous identity lookup when possible. A signed JSON Web Token lets the report service check a statement locally. It also creates a period during which an earlier statement may survive a permissions change. Choosing the lifetime is part of choosing the consistency model.

JWT defines a claims representation. In the common compact signed representation, a protected header, a payload and a signature appear as three encoded segments. Encoding lets the token travel through text-based protocols. A reader can see the claims. The signature provides integrity and evidence tied to the verification key. Keep private report contents out of the token and use protected transport.

```dot
"Token arrives" -> "Read role from payload"
"Read role from payload" -> "Report returned"
"Report returned" -> "Issuer and audience unchecked"
```

## Define a token profile before parsing

The reports API expects one configured issuer, one audience, a fixed algorithm family and a specific access-token type. Validate those constraints and required time claims using a maintained library. A key ID can select among keys already trusted for this issuer. Key type and permitted algorithms come from local configuration. Keep distinct validators for identity and access tokens even when the same provider issues both.

`GET /reports/{id}` requires a verified subject, a space-delimited scope containing the exact permission and a matching entry in `report(id,owner,tenant)`. Time validity is necessary but does not establish current object access. For high-impact writes consult current authorization state. Return an authentication challenge for absent or invalid credentials and enforce an appropriate denial policy for insufficient permissions.

```dot
"Request" -> "Verify signature and profile"
"Verify signature and profile" -> "Reject invalid token"
"Verify signature and profile" -> "Validate scope"
"Validate scope" -> "Check report ownership"
"Check report ownership" -> "Return authorized fields"
```

## Worked example

At 8,000 requests/s an extra 1.2 KB bearer token contributes 9.6 MB/s of incoming headers before transport compression. One million devices retaining one 1.2 KB token each hold 1.2 GB across clients. With a ten-minute lifetime a token issued just before a permission change may remain usable for nearly ten minutes without an independent check. Shorter lifetimes shift more traffic toward renewal.

This single-service exercise creates fresh signing material for each run. Symmetric verification means the verifier has signing ability, a poor fit for independently operated services. A production issuer can instead keep signing authority separate and distribute trusted public keys.

## Implementation

Install the example dependency in a virtual environment with `python -m pip install PyJWT==2.15.1`.

Save as `hld-jwt.py` and run `python hld-jwt.py` with Python 3.11 or newer.

```python
# dependency PyJWT==2.15.1
import secrets
import time
import jwt

key = secrets.token_bytes(32)
issuer = "https://identity.example"
now = int(time.time())
owners = {"R1": "u1", "R2": "u2"}

def issue(audience, expires):
    claims = dict(iss=issuer, sub="u1", aud=audience, iat=now - 60,
                  exp=expires, scope="reports.read")
    return jwt.encode(claims, key, algorithm="HS256", headers={"typ": "at+jwt"})

def allowed(encoded, report):
    try:
        data = jwt.decode_complete(encoded, key, algorithms=["HS256"],
            audience="reports", issuer=issuer, options={
                "strict_aud": True,
                "require": ["iss", "sub", "aud", "exp", "iat", "scope"]})
    except jwt.InvalidTokenError:
        return False
    claims = data["payload"]
    scope = claims["scope"]
    return (data["header"].get("typ") == "at+jwt"
            and isinstance(scope, str) and "reports.read" in scope.split()
            and owners.get(report) == claims["sub"])

current = issue("reports", now + 120)
cases = [allowed(current, "R1"), allowed(current, "R2"),
         allowed(issue("calendar", now + 120), "R1"),
         allowed(issue("reports", now - 10), "R1")]
assert cases == [True, False, False, False]
print("access decisions", cases)
```

```text
access decisions [True, False, False, False]
```

## Reading the result

The valid report token allows the owner's report only. A correctly signed calendar token and an expired report token both fail authentication. Work includes processing the token bytes, signature verification and an owner lookup. Bound accepted token size before spending verification work. Cache trusted keys by issuer with a controlled refresh path.

Record category counts, verification latency and refresh failures. Exclude bearer values from logs and traces. During planned rotation allow validation of still-valid prior tokens subject to policy. Emergency revocation may require immediate key removal or a current-state check. An opaque handle and an online session store give a simpler revocation boundary when local validation is unnecessary.

## Interview questions

### Can a signature keep the user's email confidential?

The payload of a signed compact token remains readable. Minimize claims and use appropriate confidentiality controls for any sensitive data.

### Why explicitly require expiration?

A library may validate a time claim only when present. The application profile must state which claims are mandatory and reject incomplete evidence.

### How would you enforce rapid account suspension?

Check active account state or a revocation version at sensitive operations, bound cache age and measure propagation. Token expiry alone leaves a window until the last valid token expires.

## Revision

Validate a precise token profile with a trusted key. Check authorization independently and budget for token size, rotation and stale permissions.
