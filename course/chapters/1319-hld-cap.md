{"id": "hld-cap", "p": "system", "g": "Databases", "title": "CAP", "level": "Advanced", "tags": ["Decide what an isolated replica can promise", "Databases"], "prerequisites": "Partitions in communication, replica state and real-time ordering", "related": ["hld-db-replication", "hld-base", "hld-availability"], "sources": {"CAP Twelve Years Later: How the \"Rules\" Have Changed - InfoQ": "https://www.infoq.com/articles/cap-twelve-years-later-how-the-rules-have-changed/", "Daniel Abadi · Consistency tradeoffs and PACELC": "https://www.cs.umd.edu/~abadi/papers/abadi-pacelc.pdf", "Consistency level choices - Azure Cosmos DB | Microsoft Learn": "https://learn.microsoft.com/en-us/azure/cosmos-db/consistency-levels"}, "date": "2026-12-31"}

## Decide what an isolated replica can promise

A room reservation is confirmed in the east region. After that confirmation a second student asks the west region whether the room is available. A network failure prevents the two regions from exchanging messages. The west region has an old copy showing free. What can it truthfully tell the second student?

The CAP result concerns linearizable consistency and availability in a system where communication partitions can occur. For one register, linearizability requires operations to appear atomic in an order respecting real time. A read beginning after a completed write must reflect that write or a later one. Availability in this model requires every request received by a non-failing node to eventually obtain a qualifying response. An unavailable error does not count as a successful register read. This is a different definition from monthly uptime.

```dot
"East confirms booked" -> "East state booked"
"West receives read" -> "West state free"
"East state booked" -> "West state free" [style=dashed,label="link interrupted",arrowhead=none]
```

## Construct two indistinguishable histories

In one history no reservation occurs. In the other east has confirmed a booking. West receives the same request, has the same local state and receives no messages in either history. Returning free is incorrect in the second. Guessing booked is incorrect in the first. Waiting for communication can preserve safety, but an indefinite partition prevents a guaranteed successful response. The assumption that east accepted the isolated write already represents a choice. A coordinated design may refuse that write instead.

Split the product interface. `GET /rooms/{id}/preview` can return a cached view with its observation time. `POST /rooms/{id}/claims` uses an authority that checks `slot(room,start,holder,revision)` and conditionally commits one holder. If the service cannot reach that authority, defer confirmation and preserve the user's pending request separately. A preview never grants access to the room.

```dot
"West client" -> "Preview with timestamp"
"West client" -> "Claim requires authority"
"Claim requires authority" -> "Reachable: conditional commit"
"Claim requires authority" -> "Isolated: no confirmation"
```

## Worked example

Suppose 1,000 previews and 40 claims arrive per second at peak. Each preview is 2 KB, so 2 MB/s reaches clients. One million slots at 120 bytes use 120 MB before indexes. During a 90-second interruption affecting one quarter of claims, around 900 attempted confirmations require a deferred response if traffic stays constant. This calculation estimates impact. It cannot prove a consistency guarantee.

The program enumerates all fixed choices available to west under identical observations. It tests them against the two possible authoritative states. It also demonstrates that a provisional local preview and a rejected confirmation can coexist.

## Implementation

Save as `hld-cap.py` and run `python hld-cap.py` with Python 3.11 or newer.

```python
histories = {"no write":"free", "completed write":"booked"}
observations = {name:("free", 7, ()) for name in histories}
assert len(set(observations.values())) == 1

def evaluate(answer):
    successful = answer in ("free","booked")
    safe = all(not successful or answer == state for state in histories.values())
    return safe, successful

for answer in ("free","booked","wait"):
    print(answer, evaluate(answer))
    assert evaluate(answer) != (True, True)

def service(local, owner_reachable):
    preview = {"observed":local, "provisional":True}
    if not owner_reachable:
        return preview, "defer claim"
    return preview, "consult authority"

print(service("free", False))
print("affected claims", 40 * 90 // 4)
```

```text
free (False, True)
booked (False, True)
wait (True, False)
({'observed': 'free', 'provisional': True}, 'defer claim')
affected claims 900
```

## Reading the result

The wait choice produces no incorrect successful read in the fixture, but it cannot guarantee completion in both histories. The local preview makes a weaker contract explicit. The finite table costs O(a × h) for a candidate answers and h histories. It illustrates the information problem, without claiming to implement a consensus system.

Keep claim identities stable across retries. When connectivity returns, recover pending requests against the authoritative state and notify users of conflicts. Authenticate each claimant and limit disclosure of holder details. Monitor quorum reachability, rejected confirmations, stale preview age and reconciliation backlog. A short timeout bounds the caller's wait but cannot reveal what happened in the isolated region.

## Interview questions

### Is CAP consistency the same as ACID consistency?

ACID consistency concerns preserving defined data invariants through transactions. CAP uses a precise observation guarantee commonly expressed as linearizability. A system can preserve a local invariant yet expose stale replicated reads.

### Can a majority keep serving during a partition?

A coordinated majority may still make progress under the protocol's assumptions. A client restricted to a minority may be unable to complete a request. That is enough to lose availability in the formal all-non-failing-nodes sense.

### Could preassigned rights change the booking decision?

A region with exclusive rights to a subset of slots can safely allocate those slots locally. Other regions cannot promise the same slots. The design changes which operations each region may perform and must handle rights transfer safely.

## Revision

Specify the operation, its successful response and the real-time order. Use two possible histories to show which facts an isolated replica lacks.
