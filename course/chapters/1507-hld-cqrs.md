{"id": "hld-cqrs", "p": "system", "g": "Messaging", "title": "CQRS", "level": "Intermediate", "tags": ["Keep a fast seat map honest about its age", "Messaging"], "prerequisites": "Materialized views, event delivery and optimistic concurrency", "related": ["hld-eda", "hld-event-source"], "sources": {"Azure · CQRS": "https://learn.microsoft.com/en-us/azure/architecture/patterns/cqrs", "Azure · Event sourcing": "https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing", "sqlite3 — DB-API 2.0 interface for SQLite databases — Python 3.15.3 documentation": "https://docs.python.org/3/library/sqlite3.html"}, "date": "2027-01-01"}

## Keep a fast seat map honest about its age

Thousands of students browse a workshop timetable at opening time. Only a few dozen seats are left. Joining room, enrollment and timetable rows for every search consumes connections needed to finish enrollment. An attractive optimization is to serve a compact seat map. The dangerous step is using the number shown there to authorize a booking.

Command Query Responsibility Segregation separates the model that validates changes from the one that answers questions. The command side understands capacity and eligibility. The query side organizes fields around a screen. Both can use one database. Storing the current write state directly is compatible with CQRS. Event sourcing is a separate choice about how to persist decisions.

```dot
"Search traffic" -> "Enrollment tables"
"Seat claims" -> "Enrollment tables"
"Enrollment tables" -> "Repeated joins"
```

## Carry a version across the two paths

A command `POST /sections/S/claims` checks identity and request key. The writer conditionally decrements remaining capacity and inserts a unique enrollment in one transaction. It returns a section revision on commit. A change feed carries `section(id,remaining,revision)` to a projector, which updates `card(id,remaining,appliedRevision)` only if the incoming snapshot is newer. A multi-section listing needs its own consistency contract.

`GET /sections/S?minRevision=8` can serve a card at revision 8 or newer. If a revision is missing, wait briefly, report that the card is catching up or perform a budgeted authoritative lookup. The last option improves read-your-writes behavior but can overload the writer if every client demands the latest state. Validate the caller and bind version tokens to a section.

```dot
"Claims" -> "Capacity authority"
"Capacity authority" -> "Change feed"
"Change feed" -> "Seat cards"
"Search" -> "Seat cards"
"Verified recent claim" -> "Revision check"
"Revision check" -> "Seat cards"
```

## Worked example

At a hypothetical 12,000 searches/s returning 2 KB each, responses consume 24 MB/s. A million 2 KB cards use 2 GB before indexes. With 300 changes/s and a stalled projector for 40 seconds, the queue reaches 12,000 events. At 900 applications/s with live writes continuing, recovery takes 20 seconds. A fixed five-second sleep after booking cannot guarantee visibility.

This single-section program deliberately delays projection. A conditional write protects the last seat even while the displayed card is stale. Production also needs transactional enrollment identity and durable feed delivery.

## Implementation

Save as `hld-cqrs.py` and run `python hld-cqrs.py` with Python 3.11 or newer.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE seats(id TEXT PRIMARY KEY, free INTEGER, rev INTEGER);
CREATE TABLE cards(id TEXT PRIMARY KEY, free INTEGER, rev INTEGER);
INSERT INTO seats VALUES('S',1,7);
INSERT INTO cards SELECT * FROM seats;
""")

def claim():
    with db:
        return db.execute("""
            UPDATE seats SET free=free-1,rev=rev+1
            WHERE id='S' AND free>0 RETURNING id,free,rev
        """).fetchone()

def card(minimum=0):
    row = db.execute("SELECT free,rev FROM cards WHERE id='S'").fetchone()
    return row if row[1] >= minimum else "catching up"

def apply(change):
    with db:
        db.execute("""INSERT INTO cards VALUES(?,?,?)
            ON CONFLICT(id) DO UPDATE SET free=excluded.free,rev=excluded.rev
            WHERE excluded.rev>cards.rev""", change)

event = claim()
assert event == ("S", 0, 8)
print("browse", card(), "owner", card(event[2]))
assert claim() is None
apply(event)
apply(("S", 1, 7))
assert card(8) == (0, 8)
print("caught up", card(8))
```

```text
browse (1, 7) owner catching up
caught up (0, 8)
```

## Reading the result

The general browse path still shows one free seat. The claimant presents revision 8 and sees a pending response. A second claim fails at the writer. After the update, a stale snapshot cannot increase the count. Indexed lookups are roughly logarithmic in sections and returning k cards adds at least k output work. Storage and projection writes increase in exchange for shorter read queries.

Measure commit-to-card latency, read fallback volume and sampled divergence. Rebuild a broken view in a separate table from a consistent snapshot and its change position, catch up and switch readers atomically. Keep student identities off public cards. Prefer a covering index or a synchronous view if one database meets both budgets.

## Interview questions

### Why can a write be successful when search still shows the old count?

The committed command and the asynchronously applied projection have separate completion points. Return the command result immediately and expose the applied revision on reads.

### Can a projector skip revisions?

A newer complete section snapshot can replace older state. A decrement event needs deduplication and a gap policy because skipping a decrement permanently inflates capacity.

### How do you prove a replacement projection is ready?

Compare rows against authoritative samples at a common watermark, verify catch-up for every partition and preserve the previous view for rollback until discrepancies are understood.

## Revision

Separate command rules and display shape. Protect scarce capacity at the writer. Define what a caller sees during lag and how to rebuild the view.
