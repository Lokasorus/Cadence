{"id": "hld-distributed", "p": "system", "g": "Fundamentals", "title": "Distributed systems", "level": "Intermediate", "tags": ["Explain two different histories behind one timeout", "Fundamentals"], "prerequisites": "Request timeouts, replication and version numbers", "related": ["hld-client", "idempotency"], "sources": {"Challenges with distributed systems | AWS Builder Center": "https://aws.amazon.com/builders-library/challenges-with-distributed-systems/", "Timeouts, retries, and backoff with jitter | AWS Builder Center": "https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/", "Reliability - AWS Well-Architected Framework": "https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/welcome.html"}, "date": "2026-12-31"}

## Explain two different histories behind one timeout

A device uploads a revised flashcard. Its progress indicator spins until the request times out. The device cannot tell whether the server was unreachable, whether it committed and lost the response or whether it is still working. In a distributed system, components communicate through messages and one component can fail while another keeps making progress. A local exception rarely tells you the remote outcome.

Begin with one writer for each card. `PUT /cards/{id}` carries a body, base version and operation ID. Keep `card(owner,id,version,text)` and `receipt(owner,operation,fingerprint,result)`. A fingerprint here is the exact tuple of card ID, version and text. Verify ownership, check the operation receipt, then apply the version condition. Commit the receipt and updated card atomically. Reversing the two checks can turn a successful retry into a false conflict.

```dot
"Device" -> "Writer" [label="update"]
"Writer" -> "Card and receipt"
"Card and receipt" -> "Reply lost"
"Reply lost" -> "Device timeout"
```

## Separate stale reads from failed writes

A follower serves cheap reads by copying the writer's log. Replication takes time. If the client has seen version nine and the follower still has eight, a successful GET may look like a rollback. Carry the highest observed version for that card. A reader unable to serve it can wait briefly or route to the writer. This gives a session a read-your-writes guarantee under the stated routing assumptions. Other clients can still observe older data.

During a partition, keep writes on the authorized side. If the current writer cannot be identified safely, defer the edit and preserve the draft locally. A new writer needs the committed receipts as well as the card values. Losing the receipts during promotion weakens retry safety.

```dot
"Device with minimum version" -> "Read router"
"Read router" -> "Follower" [label="caught up"]
"Read router" -> "Writer" [label="behind"]
"Writer" -> "Log of committed operations"
"Log of committed operations" -> "Follower" [label="replay"]
```

## Worked example

At 200 updates per second and 1,000 bytes per log entry, one replica receives 200 KB/s of payload. A 30-second disconnect accumulates 6,000 records. Replaying 500 per second while another 200 arrive takes 20 seconds to catch up. A 120-byte receipt retained for a full day at a sustained 200 operations per second needs about 2.07 GB, excluding payload fingerprints and indexes.

Trace an offline fixture with a single card at version eight. In the first history the request disappears. In the second it commits but the acknowledgement disappears. Replay the same request under both histories and check the resulting versions.

## Implementation

Save as `hld-distributed.py` and run `python hld-distributed.py` with Python 3.11 or newer.

```python
class Store:
    def __init__(self):
        self.card = (8, "before")
        self.replica = self.card
        self.receipts = {}

    def put(self, op, base, body, fault=None):
        if fault == "request":
            return "timeout"
        args = (base, body)
        if op in self.receipts:
            old, result = self.receipts[op]
            return result if old == args else "conflict"
        if base != self.card[0]:
            return "stale"
        self.card = (base + 1, body)
        self.receipts[op] = (args, self.card[0])
        return "timeout" if fault == "reply" else self.card[0]

    def read(self, minimum):
        source = self.replica if self.replica[0] >= minimum else self.card
        if source[0] < minimum:
            raise ValueError("version unavailable")
        return source

for loss in ("request", "reply"):
    s = Store()
    print(s.put("edit", 8, "after", loss), s.card[0])
    result = s.put("edit", 8, "after")
    print(result, s.replica[0], s.read(result))
    assert s.put("edit", 8, "different") == "conflict"
    assert s.put("other", 8, "old draft") == "stale"
    s.replica = s.card
    assert s.read(9) == (9, "after")
```

```text
timeout 8
9 8 (9, 'after')
timeout 9
9 8 (9, 'after')
```

## Reading the result

The first two timeout lines expose different writer versions through test instrumentation. A real client sees only the timeout. Both retries converge to nine. The replica still holds eight until explicit replay. This small state machine assumes serialized calls for one owner and card. Dictionary lookup is expected O(1), comparing a payload can take O(bytes), and receipts consume space proportional to retained operations.

Use durable transactions for production crash safety. Bound retries within an overall deadline and monitor ambiguous completions, replica lag, fallback volume and receipt expiry. Never place card contents in diagnostic labels. If the fallback path saturates, reject optional reads before letting recovery traffic starve writes.

## Interview questions

### Why does a timeout fail to prove a write failed?

Both a lost request and a lost response produce silence. Only a durable result or an equivalent reconciliation query distinguishes the histories.

### Can minimum versions guarantee a consistent multi-card view?

Each version constrains one card. A collection can still mix states from different times. A coherent snapshot requires a shared read point or a transaction covering that collection.

### What is the danger of expiring receipts too soon?

A delayed retry becomes indistinguishable from a new operation. Retain identities for the promised retry horizon and reject or reconcile requests older than that contract. A version guard helps here but cannot replace a general retry protocol.

## Revision

Treat silence as uncertainty, preserve operation identity and make the freshness requirement explicit at the read boundary.
