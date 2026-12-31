{"id": "case-tickets", "p": "system", "g": "Case studies", "title": "BookMyShow", "level": "Advanced", "tags": ["Hold adjacent theater seats as one decision", "Case studies"], "prerequisites": "SQL transactions, conditional updates and reservation leases", "related": ["case-flipkart", "hld-cqrs", "hld-locks"], "sources": {"PostgreSQL · Explicit locking": "https://www.postgresql.org/docs/current/explicit-locking.html", "DynamoDB · Concurrent updates": "https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/BestPractices_ImplementingVersionControl.html", "Stripe · Idempotent requests": "https://docs.stripe.com/api/idempotent_requests"}, "date": "2027-01-01"}

## Hold adjacent theater seats as one decision

Two groups view the same show. One selects B4 and B5, the other selects B5 and B6. Both seat maps were accurate when loaded. Each group expects either its entire selection or a clear failure. Selling B4 to the first group and B6 to the second before discovering the conflict leaves both with an unwanted partial reservation.

This hypothetical BookMyShow-style case covers seat selection, expiring holds and confirmed tickets. Assume numbered seats, one show per request and a single transactional authority per show. Recommendations and venue onboarding are separate. A cached seat map can tolerate a short delay. The final booking must be unique for every show-seat pair.

```dot
"Group A" -> "Claims B4"
"Group B" -> "Claims B6"
"Claims B4" -> "Race for B5"
"Claims B6" -> "Race for B5"
"Race for B5" -> "Partial booking"
```

## Acquire the whole set and guard the final transition

`GET /shows/S/seats` returns the layout plus an availability projection. `POST /shows/S/holds` validates identity, a bounded unique seat set and an operation key. Use `seat(show,number,state,holdId,until)` with a composite primary key. Acquire requested rows in a stable order where the database supports row locks. Atomically update only free or expired seats. Roll back everything if the affected count differs from the requested count.

Persist the original seat set and holder on the hold record. Use a trusted server deadline. On provider confirmation recheck the original count, hold identity and unexpired state within the transaction that creates the unique tickets. An expired hold must never reclaim seats assigned to someone else. Keep a durable reconciliation path for a successful charge received after expiry. Avoid holding database locks during payment.

Partitioning by show keeps most group requests local. A popular premiere still concentrates writes. Use an admission queue and a small seat-map event stream to avoid expensive repeated reads. Authenticate holder operations and disclose availability without revealing other customers' identities.

```dot
"Request B4 and B5" -> "One transaction"
"One transaction" -> "Both eligible"
"One transaction" -> "One unavailable"
"Both eligible" -> "Commit timed hold"
"One unavailable" -> "Rollback all"
"Commit timed hold" -> "Recheck before booking"
```

## Worked example

At a peak of 30,000 map refreshes/s with a 3 KB compressed view, responses consume 90 MB/s. Five hundred hold attempts/s at three seats each create up to 1,500 guarded updates/s before retries. One hundred thousand shows with 250 seats and 80 bytes per seat require 2 GB before indexes. At a 120-second hold limit, accepting five new holds/s for one 250-seat show would exhaust a sparse supply quickly, so monitor actual availability.

The SQLite fixture serializes writers using an immediate transaction. It checks that a conflict on the second seat rolls back an earlier successful change. Unique hold IDs represent previously authenticated operations.

## Implementation

Save as `case-tickets.py` and run `python case-tickets.py` with Python 3.11 or newer.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE seat(id TEXT PRIMARY KEY, holder TEXT, expiry INT, sold INT)")
with db:
    db.executemany("INSERT INTO seat VALUES(?,NULL,0,0)", [(k,) for k in ("B4","B5","B6")])

def reserve(holder, seats, now):
    if not seats or len(set(seats)) != len(seats):
        return False
    try:
        with db:
            db.execute("BEGIN IMMEDIATE")
            for seat in sorted(seats):
                changed = db.execute("""UPDATE seat SET holder=?,expiry=?
                    WHERE id=? AND sold=0 AND expiry<=?""",
                    (holder, now+10, seat, now)).rowcount
                if not changed:
                    raise ValueError("unavailable")
        return True
    except ValueError:
        return False

def confirm(holder, expected, now):
    with db:
        db.execute("BEGIN IMMEDIATE")
        rows = db.execute("""SELECT id FROM seat WHERE holder=? AND sold=0
                           AND expiry>? ORDER BY id""", (holder, now)).fetchall()
        if not expected or [r[0] for r in rows] != sorted(expected):
            return False
        db.execute("UPDATE seat SET sold=1 WHERE holder=?", (holder,))
        return True

assert reserve("H1", ["B5", "B6"], 0)
print("overlap", reserve("H2", ["B4", "B5"], 1))
assert db.execute("SELECT holder FROM seat WHERE id='B4'").fetchone() == (None,)
assert reserve("H3", ["B4", "B5"], 10)
print("old", confirm("H1", ["B5", "B6"], 11))
print("new", confirm("H3", ["B4", "B5"], 11))
assert not reserve("H4", ["B5"], 30)
```

```text
overlap False
old False
new True
```

## Reading the result

H2 tentatively gets B4 before the B5 check fails. Rollback restores B4. At expiry H3 gets both seats. H1 cannot confirm even its remaining B6 because the original group is no longer eligible. The fixture assumes the trusted original set is supplied to confirm. Indexing holder as well as seat avoids a scan on confirmation. Sorting k seats takes O(k log k), followed by indexed writes.

Track conflicts per show, wait time, expired holds and payments without tickets. A per-show serialized command processor is another option for extreme contention, with durable ordering and failover costs.

## Interview questions

### Does the seat-map cache need strict consistency?

The display can lag if the UI explains availability is subject to confirmation. The guarded write is where conflicts must be resolved.

### Why acquire seats in sorted order?

Competing transactions then request overlapping locks in a common order, reducing circular waits. Other locks may still require deadlock handling.

### What if a payment success arrives after the new holder has booked?

Preserve the new booking. Reconcile the original payment under its operation ID and follow the defined refund or alternative-seat policy.

## Revision

Hold every requested seat atomically, use server time and recheck the original set at confirmation. Separate payment uncertainty from ownership.
