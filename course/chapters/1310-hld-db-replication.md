{"id": "hld-db-replication", "p": "system", "g": "Databases", "title": "Replication", "level": "Advanced", "tags": ["Choose what a database commit acknowledgement promises", "Databases"], "prerequisites": "Transaction logs, failover and read freshness", "related": ["hld-distributed", "hld-availability"], "sources": {"PostgreSQL · Standby servers": "https://www.postgresql.org/docs/current/warm-standby.html", "PostgreSQL: Documentation: 19: 28.3. Write-Ahead Logging (WAL)": "https://www.postgresql.org/docs/current/wal-intro.html", "Reliability - AWS Well-Architected Framework": "https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/welcome.html"}, "date": "2026-12-31"}

## Choose what a database commit acknowledgement promises

A student saves a new delivery address. The write succeeds, yet refreshing the profile shows the old address. A database replica can be healthy and still be behind. The write reached the primary and the read went to a standby that had not applied the change. A different risk appears if the primary is lost before the standby durably receives that write.

Replication maintains additional copies of a data history. In a log-based primary and standby design, a transaction produces log records. The primary persists its commit according to the configured durability rule. A standby receives log records, makes them durable and applies them to its local data pages. Receiving, flushing and replaying describe different milestones.

```dot
"Write revision 12" -> "Primary commits"
"Primary commits" -> "Client success"
"Client success" -> "Replica read at 11"
```

## Give reads and writes explicit contracts

`PUT /me/address` validates the authenticated owner and expected revision. Commit `address(owner,revision,body)` and return a consistency token representing the committed point in the current history. `GET /me/address` can require that minimum point. If the chosen standby has not replayed it, wait within a short deadline or route to the primary. Validate history membership after failover. Positions from incompatible histories cannot be compared as plain integers.

With asynchronous replication, a local commit can be confirmed before it is safe on another machine. Waiting for a synchronous standby to flush can protect against loss of the primary under a stated failure model. It need not make the change queryable immediately. Waiting for replay trades more latency for a stronger visibility condition on the acknowledging standby. Define what should happen when no eligible standby is available.

```dot
"Primary log" -> "Standby receives"
"Standby receives" -> "Standby flushes"
"Standby flushes" -> "Standby replays"
"Standby flushes" -> "Durability condition"
"Standby replays" -> "Read visibility"
```

## Worked example

Assume a primary generates 8 MB/s of log at peak. Two independent streams from the primary require 16 MB/s of payload. A standby disconnected for 15 minutes needs 7.2 GB of retained log to catch up. With a 20 MB/s replay rate and another 8 MB/s arriving, draining that backlog takes 600 seconds. Actual recovery is constrained by the slowest of network, flush and replay.

The program represents commit positions with tiny consecutive integers. A standby receives through 12, flushes through 11 and applies through 10. Compare what a client may safely infer after each transition.

## Implementation

Save as `hld-db-replication.py` and run `python hld-db-replication.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass
class Standby:
    received: int
    flushed: int
    applied: int

    def advance(self, received, flushed, applied, primary):
        if not 0 <= applied <= flushed <= received <= primary:
            raise ValueError("invalid positions")
        if received < self.received or flushed < self.flushed or applied < self.applied:
            raise ValueError("history went backwards")
        self.received, self.flushed, self.applied = received, flushed, applied

    def report(self, required):
        return (self.flushed >= required,
                "standby" if self.applied >= required else "primary")

replica = Standby(10,10,10)
for step in [(12,11,10),(12,12,11),(12,12,12)]:
    replica.advance(*step, primary=12)
    print(replica.report(12))
assert replica.report(12) == (True,"standby")
try:
    replica.advance(12,11,12,12)
except ValueError as exc:
    print(exc)
print("catch-up seconds", 8 * 900 // (20-8))
```

```text
(False, 'primary')
(True, 'primary')
(True, 'standby')
invalid positions
catch-up seconds 600
```

## Reading the result

The middle state is durable on the standby yet a read requiring 12 still belongs on the primary. The final state satisfies both promises. The simplified model orders replay after durable flush and assumes one history. It does not implement a database's replication protocol. Checking a single standby costs O(1). Selecting among n candidates by inspecting each position costs O(n).

Track log bytes retained, write-to-flush distance, replay delay and read fallback traffic independently. Protect replication links and restrict access to backups. Before promotion, fence the old writer, verify the chosen standby's history and recover through its durable log. Rebuild or rewind divergent replicas using supported tooling. Replication propagates accidental deletion too, so retain separately tested recovery points.

## Interview questions

### Does another read replica increase write throughput?

It can remove read load from the primary. It also adds replication work. A single writer still orders commits and must sustain the write workload.

### What does zero measured lag mean on an idle system?

A recent replay timestamp alone may look old because nothing changed. Compare positions, heartbeat freshness and the health of the replication channel before diagnosing delay.

### Can waiting for one synchronous standby make every read safe?

Acknowledging one standby establishes only the configured condition there. A different replica can be behind, and even the acknowledging node may still need replay. Route reads using the required visibility guarantee.

## Revision

Name the exact acknowledgement milestone. Measure durable receipt separately from replay and plan for lag, promotion and independent backup recovery.
