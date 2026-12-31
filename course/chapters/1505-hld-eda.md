{"id": "hld-eda", "p": "system", "g": "Messaging", "title": "Event-driven systems", "level": "Intermediate", "tags": ["Make asynchronous completion visible to callers", "Messaging"], "prerequisites": "Domain boundaries, pub/sub and SQL transactions", "related": ["hld-pubsub", "hld-saga"], "sources": {"Azure · Event-driven architecture": "https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/event-driven", "Microservices.io · Transactional outbox": "https://microservices.io/patterns/data/transactional-outbox.html"}, "date": "2027-01-01"}

## Make asynchronous completion visible to callers

An equipment checkout must reserve a device, notify the desk and prepare a pickup label. Returning success before the device is reserved risks sending a student on a wasted trip. Waiting for the label printer inside the reservation transaction ties inventory availability to printer health. A useful event-driven boundary starts with a precise promise to the caller.

A command requests an action and can be refused. A domain event records a decision already made. `ReserveDevice` belongs to inventory because it owns the exclusive assignment rule. `DeviceReserved` describes the resulting fact. A desk can prepare a label from that fact without asking the booking service to know printer details. Moving the exclusivity decision into two racing consumers would break the rule.

```dot
"Request" -> "Lock inventory"
"Lock inventory" -> "Wait for printer"
"Wait for printer" -> "Unlock inventory"
```

## Specify ownership and event evolution

`POST /reservations` accepts a request key and authenticated borrower, conditionally assigns an available device and writes `reservation(id,device,status,revision)` plus an event in one transaction. Return the reservation ID and a pending pickup status. A relay delivers committed events. An envelope carries event ID, type, schema version, aggregate ID, revision and correlation ID. Use a separate schema version for field interpretation and a revision for ordering a device's changes.

`GET /reservations/{id}` returns both the inventory decision and the desk's applied revision. An event carrying current status can replace a stale snapshot. An event carrying only a change must either wait for missing predecessors or trigger a source lookup. Adding an optional field with a default lets older readers continue. A changed interpretation needs a deliberate migration and compatible consumers before rollout.

```dot
"Inventory transaction" -> "Reservation row"
"Inventory transaction" -> "Pending fact"
"Pending fact" -> "Relay"
"Relay" -> "Desk projection"
"Relay" -> "Notification queue"
```

## Worked example

Suppose an equipment fair creates 150 changes/s at peak. Each 600-byte event consumes 90 KB/s and two audiences receive 180 KB/s before retries. An average 20/s retained for three days uses about 3.11 GB of event bodies. If a cancellation overtakes its reservation, preparing a label from the late first event reverses the decision.

This consumer accepts versioned full-status snapshots, records unsupported versions for inspection and applies only newer revisions. It uses a local table as the desk's desired state. A separate printer service would reconcile the desired state with physical receipts.

## Implementation

Save as `hld-eda.py` and run `python hld-eda.py` with Python 3.11 or newer.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE desk(id TEXT PRIMARY KEY, rev INTEGER, label TEXT);
CREATE TABLE review(event TEXT PRIMARY KEY, reason TEXT);
""")

def receive(event):
    with db:
        if event["schema"] != 1 or event.get("state") not in ("held", "cancelled"):
            db.execute("INSERT OR IGNORE INTO review VALUES(?,?)",
                       (event["event"], "unsupported"))
            return "review"
        result = db.execute("""
            INSERT INTO desk VALUES(?,?,?)
            ON CONFLICT(id) DO UPDATE SET rev=excluded.rev,label=excluded.label
            WHERE excluded.rev > desk.rev
        """, (event["id"], event["rev"],
              "prepare" if event["state"] == "held" else "void"))
        return "applied" if result.rowcount else "stale"

held = dict(event="E1", id="R3", rev=1, state="held", schema=1)
cancel = dict(held, event="E2", rev=2, state="cancelled")
for msg in [cancel, held, cancel, dict(held, event="E3", schema=2)]:
    print(msg["event"], receive(msg))
row = db.execute("SELECT * FROM desk").fetchone()
assert row == ("R3", 2, "void")
assert db.execute("SELECT count(*) FROM review").fetchone()[0] == 1
print(row)
```

```text
E2 applied
E1 stale
E2 stale
E3 review
('R3', 2, 'void')
```

## Reading the result

Cancellation creates a tombstone, a row preserving revision 2 even though no active label remains. Removing it immediately would let a delayed reservation recreate a label. Keep the tombstone through the replay horizon. The unique key supports roughly logarithmic lookup in the number of reservations. Payload shape validation and authorization at ingestion are additional requirements.

Track latency from inventory commit to desk visibility, unsupported messages and outstanding labels. Correlate traces by reservation, restrict events to necessary fields and protect review storage. A central workflow coordinator helps when pickup requires many timed steps and explicit compensation. A direct local transaction remains simpler when a single service owns all changes.

## Interview questions

### Why should a printer failure leave the reservation intact?

Inventory availability is the accepted promise. The desk can retry preparation. If the promise includes a fixed deadline, model expiry and communicate it explicitly.

### Can revision 8 always replace revision 6?

A full authoritative snapshot can supersede earlier state. A delta such as decrement by one depends on what occurred at revision 7.

### How would you roll out a new status?

Deploy tolerant readers first, test old and new envelopes against fixtures, gate producers and watch the review queue. Retain the old interpretation for historical replay.

## Revision

Name commands and facts separately. Keep each immediate invariant with one authority and expose downstream progress. Encode ordering and compatibility as different fields.
