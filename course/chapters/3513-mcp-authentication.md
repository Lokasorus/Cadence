{"id": "mcp-authentication", "p": "ai", "g": "Agentic AI", "title": "Authentication", "level": "Advanced", "tags": ["Validate the caller context before handling a protected request", "MCP"], "prerequisites": "HTTP requests, tokens and trusted application context", "related": ["mcp-http", "tool-permissions", "ai-privacy"], "sources": {"MCP · Authorization, July 2026": "https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization", "MCP · Security best practices, July 2026": "https://modelcontextprotocol.io/specification/2026-07-28/basic/security_best_practices", "PyJWT · Usage examples": "https://pyjwt.readthedocs.io/en/stable/usage.html", "IETF RFC 9700 · OAuth 2.0 security best practice": "https://datatracker.ietf.org/doc/html/rfc9700"}, "date": "2027-01-01", "module": "MCP"}

## Validate the caller context before handling a protected request

A learner connects a course application to a private notebook over HTTP. The notebook needs a reliable basis for associating the request with a particular account. A tool argument that says the reader is Mira is merely supplied data. The resource server needs a trusted credential validation step before resolving any private records.

Authentication establishes the identity of an actor. Authorization determines the access granted to that actor. In an OAuth deployment a user can authenticate with an identity provider while a client obtains a delegated access token. The MCP resource server checks the token under the issuer's access-token contract. An access token can also represent a service with no human user. Interpret its subject only under the agreed identity model.

## Check the intended recipient

A token issued for a calendar API does not automatically grant access to a notebook. The resource server needs to establish whether the token was issued for this resource, is within its validity period and comes from a trusted issuer. Some systems issue opaque tokens that require an authorized introspection service. Others issue signed JWT access tokens validated with keys from a trusted issuer configuration.

The demonstration uses a temporary local issuer and a signature library to test one JWT contract. A protected MCP service also needs the applicable HTTP authorization and discovery behavior. The example isolates the validation boundary. It does not implement a browser sign-in, OAuth grant or production identity provider.

```dot
"HTTP request" -> "Credential validator"
"Trusted issuer settings" -> "Credential validator"
"Credential validator" -> "Reject invalid token"
"Credential validator" -> "Verified subject"
"Verified subject" -> "Separate access check"
```

## Worked example

Generate a temporary RSA key pair using a maintained library. Use the private key only in the local issuer fixture. Give the resource validator only the public key. Test a valid token and three tokens with the wrong audience, an expired lifetime or a missing subject. The output contains no credentials.

## Implementation

Install the required packages in a virtual environment with `python -m pip install PyJWT==2.15.1 cryptography==51.0.1`.

Save as `mcp-authentication.py` and run `python mcp-authentication.py` with Python 3.11 or newer.

```python
# dependency PyJWT==2.15.1 cryptography==51.0.1
import time
import jwt
from cryptography.hazmat.primitives.asymmetric import rsa

issuer = "https://identity.example"
resource = "https://notes.example/mcp"
signing = rsa.generate_private_key(public_exponent=65537, key_size=2048)
verification = signing.public_key()
now = int(time.time())

def issue(audience, expires, subject="learner-7"):
    claims = {"iss": issuer, "aud": audience, "iat": now-120, "exp": expires}
    if subject is not None:
        claims["sub"] = subject
    return jwt.encode(claims, signing, algorithm="RS256")

def principal(token):
    try:
        claims = jwt.decode(
            token, verification, algorithms=["RS256"],
            audience=resource, issuer=issuer,
            options={"require": ["iss", "aud", "sub", "iat", "exp"]})
    except jwt.InvalidTokenError:
        return None
    subject = claims["sub"]
    return (claims["iss"], subject) if isinstance(subject, str) and subject.strip() else None

tokens = [issue(resource, now+300),
          issue("https://calendar.example", now+300),
          issue(resource, now-60),
          issue(resource, now+300, None)]
identities = [principal(t) for t in tokens]
print(["verified" if value else "rejected" for value in identities])
assert identities == [(issuer, "learner-7"), None, None, None]
```

```text
['verified', 'rejected', 'rejected', 'rejected']
```

## Reading the result

The first token satisfies the configured issuer, audience, signature and required claims. The second comes from the same issuer but names another service. The third is too old and the fourth cannot identify a subject under this fixture's contract. All failures have the same outward result. A separate diagnostic can record a coarse reason without recording the raw token.

The local issuer and validator share one file for reproducibility. Real deployments separate their responsibilities. Use a vetted authentication integration with trusted key discovery, rotation, time handling and the correct token profile. Restrict accepted algorithms from server configuration. Never log bearer credentials or pass them into a model prompt.

## Connect identity to resource policy

The returned pair distinguishes subjects across issuers. The application must next check the permitted scope and resource ownership for every operation. Cache verification material according to its lifecycle and honor any required revocation policy. A verified identity alone cannot decide which notebook may be read.

## Interview questions

### Can an ID token replace an API access token?

An ID token conveys authentication information to its intended client. The resource server should require the access credential specified by its own authorization contract.

### Why check the audience when the signature is valid?

One issuer can serve many applications. A valid signature establishes origin and integrity under the key policy. The audience limits which resource can accept the credential.

### Does every MCP server require this JWT implementation?

No. This example targets one HTTP deployment profile. Credential handling depends on the transport and authorization design, and access tokens can also be opaque.

## Revision

Derive the principal from a trusted validation process. Check issuer, resource, time and required claims under the documented profile, then apply a separate access policy.
