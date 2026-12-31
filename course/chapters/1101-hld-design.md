{"id": "hld-design", "p": "system", "g": "Fundamentals", "title": "Design process", "level": "Beginner", "tags": ["Turn a vague product request into a testable design", "Fundamentals"], "prerequisites": "HTTP requests, tables and basic arithmetic", "related": ["mc-meetings", "shortener"], "sources": {"Donne Martin · System Design Primer": "https://github.com/donnemartin/system-design-primer", "Google SRE · Monitoring distributed systems": "https://sre.google/sre-book/monitoring-distributed-systems/", "sqlite3 — DB-API 2.0 interface for SQLite databases — Python 3.15.3 documentation": "https://docs.python.org/3/library/sqlite3.html"}, "date": "2026-12-31"}

## Turn a vague product request into a testable design

“Design a campus booking system” is an invitation to ask what success means. A search result can be a little old. Two students receiving confirmed bookings for the last seat is a correctness failure even if both responses took one millisecond. That difference determines where a cache belongs and which operation needs a transaction.

Imagine a university that offers fixed lab sessions. Students list sessions and reserve one seat for themselves. Leave waitlists, cancellations and room allocation out of this first design. Require at most one reservation per student per session and never exceed capacity. Aim for 99% of catalog reads under 250 ms and a definite booking result or a retrievable receipt. These are hypothetical product targets.

## Start with one write path

Use `GET /sessions?day=…` and `POST /sessions/{id}/reservations`. Derive the student from the authenticated request. Store sessions with a primary key, start time and remaining count. Give reservations a composite primary key of session and student. In one transaction recognize an existing reservation, conditionally decrement a positive counter and insert the seat record. Return the same receipt on a retry. A failed insert must roll back the decrement. A unique constraint protects identity while the counter protects total capacity.

```dot
"Student" -> "One application"
"One application" -> "Sessions + reservations"
```

## Add infrastructure for a measured constraint

Suppose repeated listings dominate database time. Introduce stateless application replicas and cache the public catalog for ten seconds. Show availability as provisional. A successful reservation response carries the authoritative receipt, so the user never needs to infer success from the cached count. Keep a direct receipt read against the writer after a timeout. The cached path can fail independently. Limit fallback traffic so an empty cache does not overload the database.

```dot
"Students" -> "Balancer" -> "API replicas"
"API replicas" -> "Catalog cache" [label="list"]
"API replicas" -> "Writer" [label="reserve"]
"Catalog cache" -> "Writer" [label="miss"]
"Writer" -> "Standby"
```

## Worked example

Assume 60,000 daily users, each making 12 catalog reads and one successful booking. If 20% of reads arrive in 120 seconds, peak-window reads average 1,200 per second. An 8,000-byte response needs 9.6 MB/s of payload. A 95% hit rate reduces listing queries to about 60 per second while client bandwidth stays the same. At 160 bytes per booking, a year adds 3.504 GB of raw rows before indexes, backups and replicas.

A popular session still serializes updates on its counter. Test that risk separately. The program implements the transaction for one seat in SQLite, including a duplicate submission after capacity reaches zero.

## Implementation

Save as `hld-design.py` and run `python hld-design.py` with Python 3.11 or newer.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE session(id INTEGER PRIMARY KEY, left_count INTEGER CHECK(left_count>=0));
CREATE TABLE seat(session_id INTEGER, student TEXT, PRIMARY KEY(session_id,student));
INSERT INTO session VALUES(9,1);
""")

def reserve(session, student):
    with db:
        db.execute("BEGIN IMMEDIATE")
        if db.execute("SELECT 1 FROM seat WHERE session_id=? AND student=?",
                      (session, student)).fetchone():
            return "existing"
        changed = db.execute("""UPDATE session SET left_count=left_count-1
                                WHERE id=? AND left_count>0""", (session,))
        if changed.rowcount == 0:
            return "unavailable"
        db.execute("INSERT INTO seat VALUES(?,?)", (session, student))
        return "reserved"

print([reserve(9, user) for user in ("A", "B", "A")])
assert db.execute("SELECT count(*) FROM seat").fetchone() == (1,)
assert db.execute("SELECT left_count FROM session").fetchone() == (0,)
print("peak reads/s", 60000 * 12 // 5 // 120)
print("bytes/year", 60000 * 160 * 365)
```

```text
['reserved', 'unavailable', 'existing']
peak reads/s 1200
bytes/year 3504000000
```

## Reading the result

A wins, B sees no supply and A recovers the receipt. Checking capacity before looking for an existing seat would misreport the last call. Each request performs a bounded number of indexed operations, roughly O(log n) for n reservations. SQLite reserves the write transaction early. That simplifies this example but does not establish the throughput of a multi-writer deployment.

Trace the slowest listing requests, lock waits per session, rejected writes and receipt lookups after timeouts. Load test a single hot session and many independent sessions. For writer failure, promote only an eligible replica under a tested recovery procedure and fence the old writer. Set an explicit loss tolerance before deciding whether confirmation must wait for synchronous replication. Protect private reservation data from shared caches.

## Interview questions

### What should you clarify before drawing the first box?

Ask whether sessions are fixed, whether a confirmation may ever be revoked, what traffic clusters around enrollment and what can be stale. Each answer changes either the data model or the failure policy.

### Why does a unique seat record alone fail?

Two different students have distinct keys. Both can insert into a session with one place left. The conditional decrement represents the shared invariant.

### When would you partition the database?

Measure sustained load and lock contention first. Partitioning by session spreads unrelated sessions and keeps their writes local. It does little for one hot counter. Admission control or preallocated unique seat records address that separate problem.

## Revision

Define the invariant, trace one operation, estimate the peak and change one architectural choice at a time. Retest the original invariant after every change.
