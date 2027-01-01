{"id": "mern-revocation", "p": "mern", "g": "MERN full stack", "module": "Identity and production backend", "title": "Token lifetimes and revocation", "level": "Advanced", "tags": ["Make expiry and early sign-out precise", "Identity and production backend"], "prerequisites": "Session lifecycle, dates and server-side state", "related": ["mern-sessions", "mern-startup"], "sources": {"Session Management - OWASP Cheat Sheet Series": "https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html", "REST Security - OWASP Cheat Sheet Series": "https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html", "Crypto | Node.js v26.15.1 Documentation": "https://nodejs.org/api/crypto.html"}, "date": "2027-01-01"}

## Make expiry and early sign-out precise

A learner signs out at 09:03. A mobile client still shows an expiry time of 09:10 and assumes the grant remains valid. An expiry time is an upper bound on acceptance. The provider may withdraw permission sooner. Model time-based expiry and explicit revocation separately, then require both checks at the point where access is granted.

An opaque access token is a random identifier presented to a service. Here the service consults its own record for the subject and expiry. A lookup digest lets the store avoid retaining the original high-entropy value. This use of a digest is for indexing a randomly generated identifier. Human-chosen passwords need a dedicated password-hashing policy. Keep token values out of console output, telemetry and URLs.

## Define the interval

Use an inclusive start and an exclusive end. A grant with lifetime 60000 milliseconds issued at time 1000 expires at 61000. A check at 60999 succeeds. At 61000 it fails even if a background cleanup job has not run. Explicit revocation removes the record earlier. An injected clock lets the entire test run deterministically without waiting a minute.

```dot
"Issue" -> "Grant record" [label="expiry 61000"]
"Grant record" -> "Accept" [label="now 60999"]
"Grant record" -> "Expired" [label="now 61000"]
"Grant record" -> "Removed" [label="sign out early"]
"Removed" -> "Deny" [label="absent"]
```

## Worked example

Issue two independent grants for the synthetic learner. Revoke the first twice. The repeated operation leaves the same absent state. The second is still valid at 60999. Move to the exact endpoint and confirm that it is no longer accepted. A zero lifetime is rejected at creation. This laboratory policy signs out one grant at a time.

## Implementation

Save as `demo.mjs`. Run `node demo.mjs` with Node.js 26.

```javascript
import assert from "node:assert/strict";
import {createHash,randomBytes} from "node:crypto";

function grantStore(clock) {
  const records = new Map();
  const key = value => createHash("sha256").update(value).digest("hex");
  return {
    issue(subject,ms) {
      if (!Number.isSafeInteger(ms) || ms < 1 || ms > 3600000)
        throw RangeError("bad lifetime");
      const value = randomBytes(32).toString("base64url");
      const start = clock();
      records.set(key(value),{subject,start,end:start + ms});
      return value;
    },
    subject(value) {
      if (typeof value !== "string" || !value) return null;
      const id = key(value);
      const row = records.get(id);
      if (!row) return null;
      const now = clock();
      if (now >= row.end) records.delete(id);
      return now >= row.start && now < row.end ? row.subject : null;
    },
    revoke(value) { records.delete(key(value)); }
  };
}
let now = 1000;
const grants = grantStore(() => now);
const first = grants.issue("A",60000);
const second = grants.issue("A",60000);
assert.equal(grants.subject(first),"A");
grants.revoke(first);
grants.revoke(first);
assert.equal(grants.subject(first),null);
now = 60999;
assert.equal(grants.subject(second),"A");
console.log("before expiry",grants.subject(second));
now = 61000;
assert.equal(grants.subject(second),null);
assert.throws(() => grants.issue("A",0),RangeError);
console.log("at expiry",grants.subject(second));
```

```text
before expiry A
at expiry null
```

## Reading the result

The decision reads the clock once per lookup. Cleanup happens on access in this small example. Grants that are never presented again would occupy memory, so add bounded background expiry in a real store. A cleanup schedule is an efficiency mechanism. The request-time check enforces correctness.

A process-local map cannot coordinate revocation across instances. Use a shared authoritative store or a maintained identity provider. Caching accepted records can introduce a delay before revocation is observed. Define that delay explicitly and avoid indefinite acceptance when the authoritative service is unavailable. This fixture illustrates a lifecycle and does not implement an OAuth server.

## Interview questions

### Why test the exact endpoint?

A less-than-or-equal comparison grants an unintended extra interval. Keep clock units consistent and test the instant before, at and after expiration. If the protocol defines skew tolerance, test that policy too.

### What changes for sign out everywhere?

A single-record deletion covers one grant. Maintain an owner index or an account-wide generation checked by every grant. Coordinate updates across all resource servers.

### Why might a short lifetime still be insufficient?

Some account or permission changes must take effect immediately. Require a current revocation or authorization decision for those operations and measure how long cached decisions can persist.

## Revision

Treat an issued grant as time-bounded and revocable. Verify the boundary on every decision, coordinate withdrawals across instances and separate storage cleanup from enforcement.
