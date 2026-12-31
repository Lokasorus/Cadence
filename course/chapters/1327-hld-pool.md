{"id": "hld-pool", "p": "system", "g": "Databases", "title": "Connection pooling", "level": "Intermediate", "tags": ["Bound database concurrency across application replicas", "Databases"], "prerequisites": "Database sessions, transaction scopes and queueing", "related": ["hld-capacity", "hld-faults", "hld-transactions"], "sources": {"Connection pools - psycopg 3.4.0.dev2 documentation": "https://www.psycopg.org/psycopg3/docs/advanced/pool.html", "Google SRE · Handling overload": "https://sre.google/sre-book/handling-overload/", "sqlite3 — DB-API 2.0 interface for SQLite databases — Python 3.15.3 documentation": "https://docs.python.org/3/library/sqlite3.html"}, "date": "2026-12-31"}

## Bound database concurrency across application replicas

A web service scales from six processes to twenty during a traffic spike. Every process opens a pool of thirty database sessions. The database previously saw at most 180 sessions and now faces demand for 600. The web tier added capacity by multiplying a downstream commitment. A connection pool reuses established sessions and limits simultaneous borrowers. Its size is also an admission decision.

Separate pool wait from query time and connection hold time. A request waits to borrow a session, holds it while executing work, then returns it. Holding a session during an unrelated remote call makes the database appear saturated even when many sessions are idle inside the application. Acquire late and release as soon as the transaction has safely ended.

```dot
"20 processes" -> "30 sessions each"
"30 sessions each" -> "600 possible sessions"
"600 possible sessions" -> "Database limit 300"
```

## Make borrowing a scoped operation

A booking API handles `POST /holds` inside a short transaction over `hold(id,owner,resource,expires)`. `GET /holds/{id}` reads by authorized owner. The service borrows one connection, sets any transaction-local tenant context, issues parameterized statements and commits or rolls back. Clear session state before reuse. A broken connection should be discarded and replaced through a controlled reconnection policy.

Bound the queue and acquisition deadline. If the pool cannot provide a connection in time, return a controlled overload response within the request budget. Do not create an unlimited new connection for every waiting caller. Keep administrative capacity separate and give background tasks their own budget so a maintenance job cannot consume every interactive slot.

```dot
"Incoming requests" -> "Bounded wait"
"Bounded wait" -> "Borrow connection"
"Borrow connection" -> "Short transaction"
"Short transaction" -> "Commit or rollback"
"Commit or rollback" -> "Return clean session"
"Bounded wait" -> "Busy" [label="deadline"]
```

## Worked example

The database permits 300 sessions. Reserve 40 for operations and 20 for batch jobs. At most 20 web processes, including rollout surge, can each receive twelve. At 2,000 requests/s with mean connection hold time 60 ms, stable average demand is about 120 concurrent sessions. Holding a session for an extra 100 ms raises demand to 320. That exceeds the entire application allocation.

At 2 KB of response payload per request, peak delivery is 4 MB/s. A million holds of 160 bytes each need 160 MB before indexing. The fixture uses two real SQLite connections to a temporary file. It models nonblocking acquisition and transaction cleanup, and deliberately raises an exception before commit.

## Implementation

Save as `hld-pool.py` and run `python hld-pool.py` with Python 3.11 or newer.

```python
import sqlite3
from contextlib import contextmanager
from tempfile import TemporaryDirectory
from pathlib import Path
from queue import Queue, Empty

@contextmanager
def borrow(pool):
    try:
        conn = pool.get_nowait()
    except Empty:
        raise RuntimeError("pool busy") from None
    try:
        with conn:
            yield conn
    finally:
        pool.put_nowait(conn)

with TemporaryDirectory() as folder:
    pool = Queue(maxsize=2)
    for _ in range(2):
        pool.put(sqlite3.connect(Path(folder) / "holds.db"))
    try:
        with borrow(pool) as db:
            db.execute("CREATE TABLE hold(id INTEGER PRIMARY KEY,owner TEXT)")
            with borrow(pool):
                try:
                    with borrow(pool):
                        raise AssertionError("unexpected third borrower")
                except RuntimeError as error:
                    print(error)
        try:
            with borrow(pool) as db:
                db.execute("INSERT INTO hold VALUES(1,'A')")
                raise ValueError("cancel")
        except ValueError:
            pass
        with borrow(pool) as db:
            print("after rollback", db.execute("SELECT count(*) FROM hold").fetchone()[0])
            db.execute("INSERT INTO hold VALUES(2,'B')")
        with borrow(pool) as db:
            print(db.execute("SELECT * FROM hold").fetchall())
        assert pool.qsize() == 2
    finally:
        while not pool.empty():
            pool.get_nowait().close()
print("sessions per process", (300-40-20)//20)
```

```text
pool busy
after rollback 0
[(2, 'B')]
sessions per process 12
```

## Reading the result

The third nested borrower receives a busy result immediately. The failed insert rolls back and the later transaction commits. A finally block returns each session even when the body raises. The example is single-threaded and assumes connection cleanup itself succeeds. A production driver pool must handle broken sessions, cancellation, reset failures, health checks and graceful shutdown. SQLite connections in this example stay on the thread that created them.

Pool queue operations have constant bookkeeping cost under ordinary conditions. Waiting time depends on contention and hold duration. Monitor wait percentiles, checked-out counts, connection creation failures and transaction age. If hold time increases, trace slow statements and remote waits before raising the pool limit. A larger pool can make database contention worse.

## Interview questions

### Why is average demand below capacity insufficient?

Arrival bursts and long transactions can overlap. A few slow operations can fill one process's local pool even when the fleet has spare capacity. Inspect tail wait and per-process skew.

### How can a connection leak data across tenants?

Session variables, temporary tables or an open transaction can outlive the request. Use transaction-local settings where supported, roll back unfinished work and require a successful reset before reuse.

### What changes after a database failover?

Idle sessions can point to a dead or former writer. Validate the target role, retire unusable connections and stagger reconnection attempts. Resolve uncertain commit results by operation identity before retrying mutations.

## Revision

Budget the sum of all pools, measure hold time separately from wait time and return only clean connections to the next borrower.
