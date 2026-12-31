{"id": "hld-oidc", "p": "system", "g": "Production", "title": "OpenID Connect", "level": "Advanced", "tags": ["Bind a verified login to the correct local account", "Production"], "prerequisites": "OAuth authorization code flow and signed tokens", "related": ["hld-oauth", "hld-auth"], "sources": {"OpenID Connect Core 1.0 incorporating errata set 2": "https://openid.net/specs/openid-connect-core-1_0.html", "IETF · RFC9700": "https://www.rfc-editor.org/rfc/rfc9700.html", "PyJWT · Usage examples": "https://pyjwt.readthedocs.io/en/stable/usage.html", "IETF · RFC8725": "https://www.rfc-editor.org/rfc/rfc8725.html"}, "date": "2027-01-01"}

## Bind a verified login to the correct local account

A university portal accepts logins from two campuses. Each campus assigns subject number 42 to a different person. One student later changes an email address. Mapping accounts by subject alone conflates people from different issuers. Mapping by email makes a mutable contact field the permanent identity key.

OpenID Connect adds authentication semantics to OAuth. The client requests the openid scope and receives an ID token describing an authentication event for that client. The issuer identifies the provider. The subject identifies a user within the issuer's namespace. The audience identifies an intended recipient. Store the verified issuer and subject together. An access token is for the resource server and may use a different format or recipient.

```dot
"Campus A subject 42" -> "Local key 42"
"Campus B subject 42" -> "Local key 42"
"Local key 42" -> "Accounts collide"
```

## Validate evidence before creating a session

At `GET /login` select a configured provider, register the login attempt with state, PKCE and a fresh nonce, and redirect to its authorization endpoint. After the protected code exchange, a maintained relying-party library should validate the signature with the expected provider's trusted keys, exact issuer, client audience, expiration, applicable time claims and the nonce supplied for this transaction. Check authorized-party requirements for multiple audiences and any requested authentication age.

Resolve `identity(issuer,subject,localUser)` under a unique composite constraint. Create or attach an account only through the defined enrollment policy. Rotate the local session on success. `GET /me` uses the session to retrieve current local profile and permissions. If calling UserInfo, verify its subject equals the ID token subject. Linking two identities deserves explicit proof of control over both accounts.

```dot
"Login attempt" -> "Configured provider"
"Configured provider" -> "Validated ID token"
"Validated ID token" -> "Check nonce"
"Check nonce" -> "Lookup issuer and subject"
"Lookup issuer and subject" -> "New local session"
```

## Worked example

At 150 login completions/s and a 2 KB ID token the backend handles about 300 KB/s of token payload. Two million 160-byte identity mappings take 320 MB before indexes. Downloading signing keys on every request adds a remote dependency. Cache trusted provider metadata and keys under a bounded refresh policy with rotation support.

The example exercises a deliberately narrow single-audience profile after a fictional successful code exchange. It uses ephemeral local signing material with PyJWT for a symmetric test fixture. A real provider normally supplies asymmetric public verification keys. The program does not implement discovery, an authorization server or browser session management.

## Implementation

Install the example dependency in a virtual environment with `python -m pip install PyJWT==2.15.1`.

Save as `hld-oidc.py` and run `python hld-oidc.py` with Python 3.11 or newer.

```python
# dependency PyJWT==2.15.1
import jwt
import secrets
import time

providers = {name: secrets.token_bytes(32) for name in
             ("https://a.example", "https://b.example")}
accounts = {}

def fixture(issuer, nonce):
    now = int(time.time())
    return jwt.encode(dict(iss=issuer, sub="42", aud="portal",
                           iat=now, exp=now + 120, nonce=nonce),
                      providers[issuer], algorithm="HS256")

def identify(encoded, expected_issuer, expected_nonce):
    claims = jwt.decode(encoded, providers[expected_issuer],
                        algorithms=["HS256"], issuer=expected_issuer,
                        audience="portal", options={
                            "strict_aud": True,
                            "require": ["iss", "sub", "aud", "exp", "iat", "nonce"]})
    if not secrets.compare_digest(claims["nonce"], expected_nonce):
        raise ValueError("different login")
    identity = (claims["iss"], claims["sub"])
    return accounts.setdefault(identity, len(accounts) + 1)

for issuer in providers:
    nonce = secrets.token_urlsafe(24)
    token = fixture(issuer, nonce)
    print("local account", identify(token, issuer, nonce))
    try:
        identify(token, issuer, "other-login")
    except ValueError as error:
        print(error)
    else:
        raise AssertionError("nonce mismatch accepted")
assert len(accounts) == 2
```

```text
local account 1
different login
local account 2
different login
```

## Reading the result

Each provider signs a different test identity with subject 42. Both succeed for their matching login and fail against an unrelated nonce. The result contains two accounts. This fixture checks nonce equality only. Production must also atomically consume the pending login once, expire it and verify the callback state. Signature verification processes token bytes and indexed identity lookup is roughly logarithmic in account count.

Monitor failure categories and key-refresh latency without collecting raw claims. Store minimal personal attributes. A first-party login can be simpler when no external identity federation is required. A provider-managed sign-in reduces local password handling but adds issuer availability and recovery dependencies.

## Interview questions

### Why does the portal need an audience check even with a valid signature?

A provider can issue authentic tokens for many clients. The portal must establish that this authentication evidence was intended for it.

### Should a verified email automatically merge two accounts?

Verification establishes an email-related claim under a provider's policy. Account ownership and linking require a separate decision, especially when addresses can be reassigned.

### How should a client respond to an unfamiliar signing key?

Refresh keys from the preconfigured issuer using bounded, coalesced requests. If the expected key remains unavailable, decline the login and record a sanitized reason.

## Revision

Validate the provider, intended client, time and transaction binding. Identify people by issuer and subject and grant application permissions separately.
