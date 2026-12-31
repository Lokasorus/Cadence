{"id": "hld-saga", "p": "system", "g": "Databases", "title": "Saga", "level": "Advanced", "tags": ["Compensate a failed booking without undoing another customer's work", "Databases"], "prerequisites": "Local transactions, outboxes and idempotent commands", "related": ["hld-distributed-tx", "hld-micro", "mc-payment"], "sources": {"Saga Design Pattern - Azure Architecture Center | Microsoft Learn": "https://learn.microsoft.com/en-us/azure/architecture/patterns/saga", "Transactional outbox pattern - AWS Prescriptive Guidance": "https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html"}, "date": "2026-12-31"}

## Compensate a failed booking without undoing another customer's work

A workshop booking crosses a seat service, a meal service and a kit supplier. Each service can commit locally. The external supplier cannot participate in the registrar's database transaction. The product allows a pending reservation and promises either a confirmed bundle or release of every tentative hold. A saga coordinates these local steps and, when needed, new operations that compensate for completed effects.

Compensation is a business action. A released seat may be offered to another student. A previous email cannot be unread. A dispatched package might require a return. Restoring a snapshot of the entire seat table would overwrite unrelated bookings. Each compensating action must identify the precise effect created by its own forward step.

```dot
"Hold seat" -> "Reserve meal"
"Reserve meal" -> "Kit unavailable"
"Kit unavailable" -> "Leaked reservations"
```

## Persist progress at step boundaries

`POST /bundles` creates `saga(id,owner,state,next_step)`. A coordinator records `effect(saga,step,reservation_id,status)` and writes outgoing commands through a transactional outbox. Each service processes a stable command ID and returns the same reservation identity when a command is retried. `GET /bundles/{id}` exposes pending, confirmed, compensating or cancelled to the owner. Restrict cancellation and status changes to authorized actors.

When the kit is definitively unavailable, compensate the meal and seat in reverse dependency order. A lost reply is different from a definite rejection. First query or repeat the original idempotent command until the outcome is known. If compensation fails, keep the saga in a recoverable intermediate state and retry that exact release. Never advertise cancellation while a required hold is still outstanding.

```dot
"Record seat hold" -> "Record meal hold"
"Record meal hold" -> "Kit declined"
"Kit declined" -> "Release exact meal"
"Release exact meal" -> "Release exact seat"
"Release exact seat" -> "Cancelled"
```

## Worked example

A booking holds seat S and meal M. The kit is unavailable. The meal release succeeds. The seat release fails temporarily. A status check must still show compensating. On recovery retry the remaining seat and preserve a different customer's reservation. A repeated recovery sees no further work.

At 100 new bookings/s with three forward commands each, expect 300 commands/s before failures. If 5% require two releases, add ten commands/s. At 600 bytes per command the total is 186 KB/s. Keeping five 300-byte effect records for one million sagas costs about 1.5 GB before indexes and message history.

## Implementation

Save as `hld-saga.py` and run `python hld-saga.py` with Python 3.11 or newer.

```python
holds = {"other-seat"}
record = {"state":"pending", "undo":[]}

def hold(key):
    holds.add(key)
    if key not in record["undo"]:
        record["undo"].append(key)

def advance(kit_available):
    if record["state"] != "pending":
        return
    hold("saga7-seat")
    hold("saga7-meal")
    if kit_available:
        hold("saga7-kit")
        record["state"] = "confirmed"
    else:
        record["state"] = "compensating"

def recover(unavailable=None):
    if record["state"] != "compensating":
        return
    while record["undo"]:
        key = record["undo"][-1]
        if key == unavailable:
            return
        holds.discard(key)
        record["undo"].pop()
    record["state"] = "cancelled"

advance(False)
recover("saga7-seat")
print(record["state"], sorted(holds))
assert record["undo"] == ["saga7-seat"]
recover()
recover()
print(record["state"], sorted(holds))
assert holds == {"other-seat"}
```

```text
compensating ['other-seat', 'saga7-seat']
cancelled ['other-seat']
```

## Reading the result

Discarding a specific key tolerates a replay of a release that has already succeeded. The stack loses an entry only after that release is known to have completed. This single-saga fixture models the state transitions in one process. Separate production services need durable records, retryable messages, deduplicated effects and reconciliation to cover failures between a remote action and its local acknowledgement.

For s forward steps, reverse compensation requires at most s distinct undo operations per pass and O(s) recorded effect identities. Repeated failures can cause more delivery attempts. Cap automatic retry rates, track oldest incomplete sagas and retain a manual resolution path. A user must be able to distinguish an unconfirmed hold from a completed booking.

## Interview questions

### What does a saga sacrifice relative to one isolated transaction?

Other operations can observe intermediate local results. Protect tentative resources using explicit holds, expiry rules and version checks. Compensation repairs business effects but does not erase the history of intermediate states.

### Why compensate in reverse order?

Later actions often depend on earlier resources. Release a dependent reservation before removing its prerequisite. Independent effects may be compensated concurrently if the business rules allow it.

### Where should an irreversible step sit?

Delay irreversible commitments until required reversible checks have succeeded. After such a commitment, define a forward recovery path, such as arranging a replacement kit, and record any remaining obligations visibly.

## Revision

Give every step a stable identity and a clear outcome. Persist incomplete compensation and release only the effects belonging to that saga.
