{"id": "hld-event-source", "p": "system", "g": "Messaging", "title": "Event sourcing", "level": "Advanced", "tags": ["Reconstruct a balance without losing the history of corrections", "Messaging"], "prerequisites": "Transactions, optimistic concurrency and event handling", "related": ["hld-eda", "hld-db-replication"], "sources": {"Azure · Event sourcing": "https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing", "sqlite3 — DB-API 2.0 interface for SQLite databases — Python 3.15.3 documentation": "https://docs.python.org/3/library/sqlite3.html"}, "date": "2027-01-01"}

## Reconstruct a balance without losing the history of corrections

A printing allowance shows 42 pages remaining. A student asks why it was 50 yesterday. A row containing only the current total cannot distinguish an eight-page job from a ten-page job followed by a credit. In event sourcing the authoritative record is the ordered history of accepted changes. Current state is the result of folding those facts through a deterministic transition function.

The stream belongs to one aggregate, the boundary inside which a rule must hold. Here one allowance cannot fall below zero. The command handler loads its history, decides whether to allow a debit and appends an event only if the stream still has the version it read. Notifications may be published later. A broker with short retention cannot serve alone as permanent history for this requirement.

```dot
"50 pages" -> "Overwrite balance"
"Overwrite balance" -> "42 pages"
"42 pages" -> "Correction unknown"
```

## Put decisions on the write path

`POST /allowances/A/debits` accepts an operation ID, pages and expected version. The stream stores `event(account,sequence,operation,kind,pages)` with unique keys on account plus sequence and on account plus operation. Repeating the same command returns its original sequence. Reusing an operation with a different body is an error. A conflicting append requires reloading and reconsidering the business decision.

`GET /allowances/A?through=2` folds the ordered prefix. A correction is another event with a reason and reference to the original job in a production schema. Replay must avoid sending receipts, querying today's policy or applying a new conversion rate to old debits. Record the accepted quantity in the event. Version event formats and teach readers how to interpret older data.

```dot
"Command and expected version" -> "Validate state"
"Validate state" -> "Append if current"
"Append if current" -> "Immutable stream"
"Immutable stream" -> "Snapshot at 2"
"Snapshot at 2" -> "Apply later credits"
```

## Worked example

Start at zero. Grant 50 at revision 1, debit 10 at revision 2 and credit 2 at revision 3. A reader at revision 2 sees 40. Two writers observing revision 1 cannot both claim revision 2. At 400 changes/s peak and 300 bytes per event ingest is 120 KB/s. Sustaining 40/s on average for a year takes about 378 GB before indexes and replicas.

The SQLite demonstration serializes decisions with a write transaction. A dedicated event store can instead implement an atomic append conditioned on the current stream version.

## Implementation

Save as `hld-event-source.py` and run `python hld-event-source.py` with Python 3.11 or newer.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("""CREATE TABLE events(
 account TEXT, seq INTEGER, op TEXT, kind TEXT, pages INTEGER,
 PRIMARY KEY(account,seq), UNIQUE(account,op))""")

def read(account, through=10**12):
    balance = version = 0
    for version, kind, pages in db.execute(
        "SELECT seq,kind,pages FROM events WHERE account=? AND seq<=? ORDER BY seq",
        (account, through)):
        balance += pages if kind == "credit" else -pages
    return version, balance

def append(account, expected, op, kind, pages):
    if kind not in ("credit", "debit") or type(pages) is not int or pages <= 0:
        raise ValueError("invalid change")
    with db:
        db.execute("BEGIN IMMEDIATE")
        prior = db.execute("SELECT seq,kind,pages FROM events WHERE account=? AND op=?",
                           (account, op)).fetchone()
        if prior:
            if prior[1:] != (kind, pages):
                raise ValueError("operation reused")
            return prior[0]
        version, available = read(account)
        if version != expected:
            raise ValueError("stale version")
        if kind == "debit" and pages > available:
            raise ValueError("insufficient pages")
        db.execute("INSERT INTO events VALUES(?,?,?,?,?)",
                   (account, version + 1, op, kind, pages))
        return version + 1

append("A", 0, "grant", "credit", 50)
append("A", 1, "print", "debit", 10)
assert append("A", 1, "print", "debit", 10) == 2
for version in (1, 2):
    try:
        append("A", version, "large", "debit", 45)
    except ValueError as error:
        print(error)
append("A", 2, "refund", "credit", 2)
assert read("A") == (3, 42)
print(read("A", 2), read("A"))
```

```text
stale version
insufficient pages
(2, 40) (3, 42)
```

## Reading the result

The stale request fails before testing the amount. Retrying against current state then reveals insufficient pages. The correction preserves both decisions. A fold costs linear time in stream length and constant balance memory. A versioned snapshot every 100 changes can bound the ordinary tail read to 99 events if snapshots stay current. Verify snapshots by replay and fall back to history on mismatch.

Limit credit operations to authorized services. Keep personal details outside permanent facts where feasible. Track version conflicts, replay duration and snapshot drift. For simple CRUD with rare audit questions, a transactionally maintained audit table may be cheaper to operate.

## Interview questions

### Does publishing change notifications imply event sourcing?

Only if the event history is authoritative and sufficient to derive the domain state. Notifications often omit details or expire.

### Why look up the operation before checking the version?

A successful write whose response was lost already advanced the stream. Testing the stale expected version first would reject a legitimate retry.

### Can a snapshot replace backups?

A damaged snapshot may be rebuilt from history. Losing history also loses the explanation for old balances, so independently protect and test restoration of the stream and its readers.

## Revision

Decide once, append conditionally and replay deterministically. Correct with another fact. A snapshot accelerates reconstruction and must carry the exact stream version.
