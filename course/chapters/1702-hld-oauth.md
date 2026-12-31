{"id": "hld-oauth", "p": "system", "g": "Production", "title": "OAuth 2", "level": "Intermediate", "tags": ["Grant a planner limited calendar access", "Production"], "prerequisites": "Browser redirects, HTTPS and scoped permissions", "related": ["hld-auth", "hld-http"], "sources": {"IETF · RFC6749": "https://www.rfc-editor.org/rfc/rfc6749.html", "IETF · RFC9700": "https://www.rfc-editor.org/rfc/rfc9700.html", "IETF · RFC7636": "https://www.rfc-editor.org/rfc/rfc7636.html", "OAuthLib · WebApplicationClient": "https://oauthlib.readthedocs.io/en/latest/oauth2/clients/webapplicationclient.html"}, "date": "2027-01-01"}

## Grant a planner limited calendar access

A timetable app needs to create study blocks in a student's calendar. The student already has a calendar provider. Sharing the account password would give the planner excessive power and make selective revocation difficult. OAuth 2 lets the provider issue delegated access with a specific scope. The calendar API still decides whether each operation is permitted.

The resource owner authorizes access. The planner is the client, the provider's authorization server handles interaction and token issuance, and the calendar API is the resource server. An authorization code is a short-lived intermediate grant delivered through the browser. An access token is presented to the intended API. A refresh token, if issued, allows the client to obtain further access under the provider's policy. These artifacts have different recipients and lifetimes.

```dot
"Student" -> "Planner holds broad account access"
"Planner holds broad account access" -> "All calendar functions"
```

## Bind the redirect to a single transaction

Register a precise redirect URI and expected issuer. When `GET /calendar/connect` starts, create `pending(session,issuer,state,verifier,redirect,expires)` in protected short-lived storage. State binds the callback to the initiating browser transaction. Proof Key for Code Exchange uses a fresh high-entropy verifier and sends its S256 challenge in the authorization request. The authorization server associates that challenge with the code.

After consent the browser returns to the registered callback. Check the expected transaction, issuer as appropriate and state, handle rejection, and consume the pending transaction once. Exchange the code over a protected back channel with the original redirect and verifier. A confidential backend also authenticates itself using its registered method. The API checks token validity, intended recipient, permissions and resource ownership before creating the event.

```dot
"Planner" -> "Provider" [label="scope and challenge"]
"Provider" -> "Callback" [label="code and state"]
"Callback" -> "Token endpoint" [label="code and verifier"]
"Token endpoint" -> "Planner backend" [label="access token"]
"Planner backend" -> "Calendar API"
```

## Worked example

At a peak 80 connection starts/s and a five-minute lifetime, as many as 24,000 pending transactions may coexist if none completes. At 500 bytes each that is 12 MB before indexes. A 2 KB token exchange per success at 80/s adds about 160 KB/s of application payload. Delete expired state and avoid putting callback parameters in access logs.

The program uses OAuthLib to prepare and parse a public client's authorization-code exchange. The two reserved example domains are never contacted. The callback is a local fixture. It checks transaction binding and outgoing form construction, leaving provider consent, token issuance and API validation to a real deployment.

## Implementation

Install the example dependency in a virtual environment with `python -m pip install oauthlib==4.0.1`.

Save as `hld-oauth.py` and run `python hld-oauth.py` with Python 3.11 or newer.

```python
# dependency oauthlib==4.0.1
import base64
import hashlib
import secrets
from urllib.parse import urlencode, urlsplit, parse_qs
from oauthlib.oauth2 import WebApplicationClient, MismatchingStateError

client = WebApplicationClient("planner")
redirect = "https://planner.example/callback"
state = secrets.token_urlsafe(32)
verifier = secrets.token_urlsafe(48)
digest = hashlib.sha256(verifier.encode("ascii")).digest()
challenge = base64.urlsafe_b64encode(digest).decode("ascii").rstrip("=")
uri = client.prepare_request_uri(
    "https://provider.example/authorize", redirect_uri=redirect,
    scope=["calendar.events.write"], state=state,
    code_challenge=challenge, code_challenge_method="S256")
params = parse_qs(urlsplit(uri).query)
assert params["code_challenge"] == [challenge] and verifier not in uri
print(params["response_type"][0], params["code_challenge_method"][0])

def callback(value):
    return redirect + "?" + urlencode({"state": value, "code": "local-grant"})

try:
    client.parse_request_uri_response(callback("unrelated"), state=state)
except MismatchingStateError:
    print("unrelated callback refused")
else:
    raise AssertionError("state was not checked")
grant = client.parse_request_uri_response(callback(state), state=state)
body = client.prepare_request_body(code=grant["code"], redirect_uri=redirect,
                                   code_verifier=verifier)
form = parse_qs(body)
assert form["code_verifier"] == [verifier]
assert form["redirect_uri"] == [redirect]
print(form["grant_type"][0], "form ready")
```

```text
code S256
unrelated callback refused
authorization_code form ready
```

## Reading the result

The browser request contains the challenge. The original verifier appears in the token request. The unrelated callback fails before the matching one produces a form. Constructing these messages costs linear work in encoded bytes. In production avoid logging any of them. Measure consent cancellation, pending transaction expiry and token endpoint latency with sanitized categories.

Request minimal scopes, protect refresh tokens in server-side storage and honor revocation. Use a maintained provider integration for production. OAuth delegation alone does not specify how the planner establishes a signed-in user identity. OpenID Connect supplies that additional contract.

## Interview questions

### Why send both state and a PKCE challenge?

In this flow state associates a callback with the correct browser transaction. PKCE ties code redemption to possession of the original verifier. They protect different steps.

### Can a mobile app safely rely on one embedded client secret?

An installed public client cannot keep a shared application secret confidential. Use the provider's supported public-client flow with PKCE and approved redirects.

### What happens if the code exchange response is lost?

A code may already be consumed. Follow the provider's recovery rules, discard uncertain transaction state when necessary and restart authorization instead of assuming a second exchange will succeed.

## Revision

Identify the four actors, bind the transaction and request minimal scopes. Keep codes, verifiers and tokens within their intended channels.
