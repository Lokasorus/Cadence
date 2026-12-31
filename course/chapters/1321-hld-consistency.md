{"id": "hld-consistency", "p": "system", "g": "Databases", "title": "Consistency models", "level": "Advanced", "tags": ["Test the histories a reader is allowed to observe", "Databases"], "prerequisites": "Versioned reads, replica lag and message ordering", "related": ["hld-cap", "hld-pacelc", "hld-client"], "sources": {"Consistency level choices - Azure Cosmos DB | Microsoft Learn": "https://learn.microsoft.com/en-us/azure/cosmos-db/consistency-levels", "PostgreSQL · Standby servers": "https://www.postgresql.org/docs/current/warm-standby.html", "Challenges with distributed systems | AWS Builder Center": "https://aws.amazon.com/builders-library/challenges-with-distributed-systems/"}, "date": "2026-12-31"}

## Test the histories a reader is allowed to observe

A student creates a discussion thread, sees it on one device, then opens a response that refers to a thread missing from another device. A metric saying the replicas are usually fifty milliseconds apart does not specify whether this observation is permitted. A consistency model constrains the histories clients can observe. A replication mechanism is one way of trying to implement those constraints.

Linearizability requires a legal sequential order respecting real-time precedence. Sequential consistency preserves each client's program order in one legal global order but may reorder independent clients relative to wall-clock completion. Causal consistency preserves dependencies such as observing a parent before acting on it. Concurrent, unrelated updates need not receive the same order everywhere. Eventual convergence alone provides fewer guarantees about intermediate reads.

```dot
"Write thread v4" -> "Replica A at 4"
"Replica A at 4" -> "Read 4"
"Read 4" -> "Route to B at 2"
"Route to B at 2" -> "Read 2"
```

## Turn a session guarantee into a routing rule

Read-your-writes requires a session to observe its own completed updates or a later state. Monotonic reads prevent that session from moving backward after observing a newer version. These properties are distinct. A session that has never written anything can still observe a regression. A bounded-staleness contract limits lag by an explicitly defined measure, such as versions or elapsed time.

For one thread with a single ordered history, keep `thread(id,version,body)` and return a version from `PUT /threads/{id}`. A session tracks the largest version written and the largest version read. `GET /threads/{id}` requires at least the maximum of those two numbers. Check authorization on every read. Constrain tokens to their resource and history so one thread's version cannot be mistaken for another's.

```dot
"Session wrote 4" -> "Minimum allowed version"
"Session read 5" -> "Minimum allowed version"
"Minimum allowed version" -> "Prefer local at 3?"
"Prefer local at 3?" -> "Reject stale copy"
"Reject stale copy" -> "Read from copy at 5"
```

## Worked example

A client wrote version 4 and later read version 5 written by someone else. The nearby replica now offers 4. That satisfies read-your-writes but violates monotonic reads. A remote replica at 5 satisfies both. Another client may already have completed version 6. Seeing 5 therefore need not provide linearizability.

Suppose 2,000 reads/s return 3 KB each. Aggregate payload is 6 MB/s. If 8% of local reads fall behind the required version, expect 160 remote reads/s. Keeping a 16-byte thread and version pair for 100 threads in each of 50,000 active sessions costs roughly 80 MB before metadata.

## Implementation

Save as `hld-consistency.py` and run `python hld-consistency.py` with Python 3.11 or newer.

```python
def allowed(written, observed, offered):
    return offered >= written, offered >= observed

def choose(replicas, written, observed):
    minimum = max(written, observed)
    candidates = [(delay, name, version) for name,version,delay in replicas
                  if version >= minimum]
    if not candidates:
        return "wait or fail"
    _, name, version = min(candidates)
    return name, version

for offer in (3,4,5):
    print(offer, allowed(4,5,offer))
copies = [("near",4,8), ("far",5,60), ("primary",6,90)]
print(choose(copies,4,5))
print(choose(copies[:1],4,5))
assert allowed(6,4,5) == (False, True)
assert choose(copies,6,5) == ("primary",6)
```

```text
3 (False, False)
4 (True, False)
5 (True, True)
('far', 5)
wait or fail
```

## Reading the result

The first Boolean checks read-your-writes and the second checks monotonic reads. Version four passes only the first. A client that has just written six after reading four provides the reverse counterexample. The router chooses the lowest-delay eligible copy, not necessarily the most recent. If none qualifies it must wait, redirect or report the inability to satisfy the contract.

The candidate scan takes O(r) time and O(r) space for r replicas. A single running minimum can avoid materializing candidates. A real system must enforce the minimum during the read itself because observed replica health can change. Track wait duration, token failures and fallback rates. For a reply depending on a parent in a different partition, a single per-thread integer may be insufficient. Carry a dependency token, use a consistent snapshot or co-locate the related records.

## Interview questions

### Does eventual convergence imply monotonic reads?

During replica catch-up a client may alternate between a current and a lagging copy. They can eventually agree even though the earlier session history contained a regression.

### Can sticky routing implement these guarantees?

Staying on a current replica can help. A failover to a lagging replica or a write through another path breaks that assumption. Preserve a session requirement that survives rerouting.

### How would you test linearizability more generally?

Record invocation and completion times, inputs and observed results. Look for a sequential execution consistent with the object's specification and real-time precedence. The local two-Boolean check here establishes only the specified session properties for one ordered register.

## Revision

State what the reader must observe, how long the guarantee lasts and how the system responds when no replica can satisfy it.
