{"id": "hld-secrets", "p": "system", "g": "Production", "title": "Secrets", "level": "Intermediate", "tags": ["Rotate a service dependency without interrupting active work", "Production"], "prerequisites": "Workload identity, leases and service configuration", "related": ["hld-encryption", "hld-heartbeats"], "sources": {"OWASP · Secrets Management": "https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html", "HashiCorp Vault · Lease, renew and revoke": "https://developer.hashicorp.com/vault/docs/concepts/lease"}, "date": "2027-01-01"}

## Rotate a service dependency without interrupting active work

A service uses a database credential that changes while requests are running. Restarting every process simultaneously creates a connection spike. Keeping the old connection pool forever prevents timely revocation. A rotation design must define how a workload obtains permission, verifies a replacement, switches new work and retires old connections within a controlled interval.

A secret is a value whose disclosure can grant access or reveal protected information. A secret reference identifies where authorized software can obtain that value. A version identifies one generation. A lease limits how long the workload may rely on it. Static configuration can contain a reference and renewal policy. The sensitive value should arrive through an approved runtime identity and remain out of source, build artifacts, logs and diagnostic responses.

```dot
"Shared configuration" -> "Restart every instance"
"Restart every instance" -> "Connection spike"
"Connection spike" -> "Requests delayed"
```

## Prepare a replacement before shifting traffic

A workload authenticates with its platform identity and requests a narrowly scoped lease. Keep `pool(version,expires,active,draining)` as operational metadata. A background task obtains the next authorized generation, creates a separate pool and runs a minimal readiness check. If the check succeeds, atomically route new requests to the replacement. Existing operations can finish on the previous pool within the allowed drain window. Close it and retire its lease.

`GET /health/ready` should expose only availability. Authorized operations telemetry can report remaining lease time and counts by generation without returning credential material. A failed renewal can use the current pool only while policy and validity permit. An emergency revocation needs a faster cutover than planned rotation and may require interrupting work. Never allow an expired generation to become the fallback merely to improve uptime.

```dot
"Workload identity" -> "Lease provider"
"Lease provider" -> "Check new pool"
"Check new pool" -> "Route new work"
"Existing work" -> "Drain previous pool"
"Drain previous pool" -> "Close and retire"
```

## Worked example

With 600 application replicas holding ten-minute leases, evenly spaced renewals every eight minutes average 1.25 requests/s. A coordinated restart could generate 600 requests in one second. At 2 KB per protected response that is a 1.2 MB/s burst. Two overlapping pools of eight connections per replica could create 9,600 connections instead of 4,800. At 64 KB of client state per connection that approaches 614 MB. Limit how many replicas rotate together.

The code manages synthetic generation metadata only. An explicit readiness result stands in for the managed provider and connection check. The trace covers unsuccessful preparation, a request spanning a successful switch, retirement and expiry.

## Implementation

Save as `hld-secrets.py` and run `python hld-secrets.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass
class Pool:
    version: int
    expires: int
    active: int = 0
    draining: bool = False
    closed: bool = False

    def finish(self):
        if self.active <= 0:
            raise ValueError("unmatched release")
        self.active -= 1
        if self.draining and self.active == 0:
            self.closed = True

class Router:
    def __init__(self, initial):
        self.current = initial

    def acquire(self, now):
        pool = self.current
        if pool.closed or pool.draining or now >= pool.expires:
            raise RuntimeError("unavailable")
        pool.active += 1
        return pool

    def install(self, candidate, ready, now):
        old = self.current
        if not ready or candidate.expires <= now or candidate.version <= old.version:
            return False
        self.current = candidate
        old.draining = True
        old.closed = old.active == 0
        return True

router = Router(Pool(1, 60))
first = router.acquire(30)
assert not router.install(Pool(2, 100), False, 35)
assert router.current is first
assert router.install(Pool(3, 120), True, 40)
second = router.acquire(41)
print("versions", first.version, second.version)
assert not first.closed
first.finish()
second.finish()
print("retired", first.closed)
try:
    router.acquire(120)
except RuntimeError as error:
    print(error)
```

```text
versions 1 3
retired True
unavailable
```

## Reading the result

Generation two never receives work. Generation three becomes current while one operation still holds generation one. The final release closes the old pool. Admission at the exact expiry fails. Each logical transition is constant time. Production needs synchronized transitions, cleanup of rejected candidates and deadlines for stuck requests. This serialized example assumes a fresh candidate object each time.

Monitor lease time remaining, refresh errors, connection spikes and unretired generations. Restrict administrative access and audit decisions. Avoid sharing one credential across unrelated workloads. A managed database identity can remove much application-level rotation code, although its client still needs a tested refresh and recovery path.

## Interview questions

### Why avoid refreshing only when a user request arrives?

That request would absorb provider latency and many concurrent requests could refresh at once. Renew early with jitter and coalesce concurrent refreshes.

### Should a routine secret rotation always terminate existing transactions?

If policy permits overlap, drain them within a bounded deadline. Emergency revocation may require immediate closure and explicit reconciliation of uncertain writes.

### How would you test a provider outage safely?

Use a local provider fixture that rejects renewals, advance a controlled clock through expiry and assert that no new work enters an invalid pool. Verify readiness and redacted alerts too.

## Revision

Use workload identity and minimum permissions. Verify replacements, switch admission, drain old work and honor expiry even during outages.
