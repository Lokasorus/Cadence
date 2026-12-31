{"id": "hld-pacelc", "p": "system", "g": "Databases", "title": "PACELC", "level": "Advanced", "tags": ["Compare the healthy path with the partition path", "Databases"], "prerequisites": "CAP, acknowledgement policies and network latency", "related": ["hld-cap", "hld-latency", "hld-db-replication"], "sources": {"Daniel Abadi · Consistency tradeoffs and PACELC": "https://www.cs.umd.edu/~abadi/papers/abadi-pacelc.pdf", "Consistency level choices - Azure Cosmos DB | Microsoft Learn": "https://learn.microsoft.com/en-us/azure/cosmos-db/consistency-levels", "PostgreSQL · Standby servers": "https://www.postgresql.org/docs/current/warm-standby.html"}, "date": "2026-12-31"}

## Compare the healthy path with the partition path

A team designs two regions to keep course progress close to students. They discuss what to do if the regions disconnect, then discover that even a healthy cross-region write adds 80 ms. The partition policy answers only part of the design question. The usual cost of coordination may affect every edit while a partition happens rarely.

PACELC is a way to organize these decisions. If communication partitions occur, ask how the operation trades availability against consistency. Else, under ordinary communication, ask how coordination for the chosen consistency guarantee affects latency. Treat it as a reasoning framework. It does not assign a fixed number of milliseconds to a database or imply that every mechanism has exactly two possible modes.

```dot
"Client" -> "Local region"
"Local region" -> "Acknowledge locally"
"Local region" -> "Later copy to remote"
```

## Distinguish product operations

`PUT /progress/{lesson}` stores `progress(owner,lesson,position,version)`. An offline-friendly product can accept a draft locally and reconcile when connected. A numeric maximum works only when position cannot intentionally move backward. If users can rewind or reset a course, preserve the reset identity and define conflict handling. `GET /progress/{lesson}` can use a session token to avoid apparent rollback.

A separate `POST /certificates` checks authoritative completion records and creates a unique credential. The product may accept a greater latency cost and defer issuance during a partition. A replica acknowledgement concerns persistence at a particular node. Safe issuance also needs one authoritative decision order and a read path consistent with that order. Replicating two independently accepted certificates after the fact cannot enforce uniqueness.

```dot
"Request" -> "Link available?"
"Link available?" -> "Healthy path" [label="yes"]
"Link available?" -> "Partition policy" [label="no"]
"Healthy path" -> "Measure coordination cost"
"Partition policy" -> "Draft or defer by operation"
```

## Worked example

Consider one local write taking 8 ms, with a further 80 ms round trip and 4 ms remote persistence when required sequentially. Local acknowledgement takes 8 ms. Waiting for the remote commit path takes 92 ms. At 500 writes/s with stable arrivals, expected in-flight work rises from four to 46 operations under those fixed durations. At 600 bytes per change the replication payload is 300 KB/s. One day at an average of 50 changes/s adds 2.592 GB of retained change records.

The program compares two hypothetical contracts under several network conditions. It separates the question of receiving a response from the meaning of that response. A locally accepted draft is never reported as a finalized certificate.

## Implementation

Save as `hld-pacelc.py` and run `python hld-pacelc.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Policy:
    action: str
    remote_required: bool

def decide(policy, remote_ms):
    if remote_ms is None:
        if policy.remote_required:
            return "deferred", None
        return "local draft", 8
    if remote_ms < 0:
        raise ValueError("invalid delay")
    if policy.remote_required:
        return "confirmed", 8 + remote_ms + 4
    return "local draft", 8

draft = Policy("progress", False)
award = Policy("certificate", True)
for delay in (20,80,None):
    for rule in (draft,award):
        state, ms = decide(rule, delay)
        active = 500 * ms / 1000 if ms is not None else None
        print(rule.action, delay, state, ms, active)

assert decide(award, None) == ("deferred", None)
assert decide(award, 80) == ("confirmed", 92)
assert decide(draft, None)[0] != "confirmed"
```

```text
progress 20 local draft 8 4.0
certificate 20 confirmed 32 16.0
progress 80 local draft 8 4.0
certificate 80 confirmed 92 46.0
progress None local draft 8 4.0
certificate None deferred None None
```

## Reading the result

A missing duration represents an operation with no successful confirmation under this policy. The caller may still receive a prompt deferred response. Its actual timeout cost would contribute to the required worker budget. This constant-time model deliberately omits queues, overlapping work, retries and varying network delay. Measure complete latency distributions before choosing a deployment.

Co-locating the authority with its most frequent writers can shorten the usual path. A replicated read cache can reduce latency for other operations with weaker freshness needs. Protect pending drafts by owner, keep a durable retry ID for issuance and monitor commit waits, stale reads and time pending separately. Exercise a controlled region isolation and verify the product language remains accurate.

## Interview questions

### Does asynchronous replication imply users always see stale data?

A writer-routed read or a caught-up replica can return fresh state. The question is which freshness guarantee holds under delay and failure, including what happens when no sufficiently current copy is reachable.

### Can a system change the trade-off per request?

Some systems expose different read or write modes. Verify the actual guarantees, session behavior and failover rules of each mode. An application can also separate a provisional draft endpoint from a definitive operation.

### Why is a regional average misleading?

Users far from the authority experience a different network path. Aggregate means hide tail latency and changes in traffic distribution. Compare operation-specific regional percentiles and outcomes during both normal and impaired conditions.

## Revision

Evaluate failure behavior and everyday coordination cost separately. Explain the precise meaning of local acceptance, durable acknowledgement and definitive confirmation.
