{"id":"idempotency","p":"system","g":"Distributed systems","title":"Idempotent APIs and ambiguous retries","level":"Advanced","tags":["retry","outbox","database","failure recovery"],"prerequisites":"HTTP requests, transactions and unique constraints","related":["checkpoint"],"sources":{"AWS · Client tokens":"https://docs.aws.amazon.com/AmazonECS/latest/developerguide/ECS_Idempotency.html","SQLite · Transactions":"https://www.sqlite.org/lang_transaction.html"},"date":"2026-12-31"}

## The reply that never arrived

A phone submits a new study task. The server commits the insert, then the connection drops. The phone sees exactly the same timeout it would have seen if the request had never arrived. Blindly repeating the insert creates a duplicate in the first history. Giving up loses the task in the second.

The phone needs a way to ask for **the same logical operation** again. It creates an operation ID before the first attempt, stores it with the pending mutation and reuses it across network retries and restarts. A deliberate second task with identical text gets its own ID. Hashing only the task title would collapse these distinct intentions.

## Contract and boundaries

Assume authenticated clients, one writable database, and an API that promises one stored task per retained operation ID. The server derives the account from the authenticated session. A client supplies a key scoped to that account and operation. The create endpoint accepts a title with a fixed normalization rule. Extra fields would need to participate in comparison if they change the effect.

```text
POST /tasks
Idempotency-Key: op-37

{"title":"Review scheduling"}

201 Created
{"task_id":1}
```

```dot
"Phone with stored key" -> "API worker"
 "API worker" -> "Transaction"
 subgraph cluster_db {
 color="#867abb"
 "Transaction" -> {"Task" "Receipt"}
 {"Task" "Receipt"} -> "Commit"
 }
 "Commit" -> "Reply lost" -> "Retry with same key" -> "Look up receipt" -> "Return original ID"
```



|Observed state|Response|Effect|
|---|---|---|
|Unused key|201 and new ID|Create|
|Same key, equivalent body|Stored 201 and ID|Reuse|
|Same key, different body|409 conflict|Reject|
|Temporary database failure|Retryable error|Check again with same key|

A replay must pass authorization again. A key identifies a request. Possession of it grants no permission to access the stored result.

## Worked example

```text
Phone             API               Primary database
  │ create k=37    │                       │
  ├───────────────▶│ BEGIN                 │
  │                ├── task + receipt ────▶│
  │                │◀────────── committed ─┤
  × lost response  │                       │
  │ retry k=37     │                       │
  ├───────────────▶│ read receipt          │
  │                │◀────────────── ID 1 ──┤
  │◀── 201, ID 1 ──┤                       │
```

The atomic boundary must include both writes. If the server saves the task first and crashes before writing the receipt, the next attempt sees an unused key. Saving a success receipt first has the opposite failure. The client can receive a success for a task that never existed.

## Implementation

Save as `tasks.py` and run with Python 3. Each call uses its own connection to a temporary file, so retries cross a real connection boundary. SQLite's immediate transaction acquires the writer slot before the lookup. The context manager commits on success and rolls back exceptions. A second writer waits up to the configured timeout or gets a database error.

```python
import sqlite3
import tempfile
from contextlib import closing
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

def create(path, account, key, title):
    title = title.strip()
    if not key or not title:
        raise ValueError("missing key or title")
    with closing(sqlite3.connect(path, timeout=5)) as db, db:
        db.execute("BEGIN IMMEDIATE")
        row = db.execute(
            "SELECT title, task FROM receipt WHERE account=? AND op=?",
            (account, key)).fetchone()
        if row:
            if row[0] != title:
                return 409, None
            return 201, row[1]
        task = db.execute("INSERT INTO task(account,title) VALUES (?,?)",
                          (account, title)).lastrowid
        db.execute("INSERT INTO receipt VALUES (?,?,?,?)",
                   (account, key, title, task))
        return 201, task

with tempfile.TemporaryDirectory() as folder:
    path = Path(folder) / "tasks.db"
    with closing(sqlite3.connect(path)) as db:
        db.executescript("""
          CREATE TABLE task(id INTEGER PRIMARY KEY, account TEXT, title TEXT);
          CREATE TABLE receipt(account TEXT NOT NULL, op TEXT NOT NULL,
            title TEXT NOT NULL, task INTEGER NOT NULL, PRIMARY KEY(account,op));
        """)
    def retry(_):
        return create(path, "alice", "op-37", "Review scheduling")
    with ThreadPoolExecutor(2) as pool:
        replies = list(pool.map(retry, range(2)))
    assert replies == [(201,1), (201,1)]
    assert create(path,"alice","op-37","Changed") == (409,None)
    assert create(path,"bob","op-37","Review scheduling") == (201,2)
    with closing(sqlite3.connect(path)) as db:
        assert db.execute("SELECT count(*) FROM task").fetchone()[0] == 2
    print(replies)
```

```text
[(201, 1), (201, 1)]
```

## From one writer to a service

The single writer makes the race easy to see, but also serializes unrelated accounts. In a server database, claim a unique key within a transaction, let conflicts wait for the winning transaction, then fetch its committed result or retry the transaction according to the database's isolation rules. A separate read from a lagging replica cannot safely decide that a key is unused.

For 2 million new operations per day and seven days of retention, keep 14 million receipts. At an assumed 300 bytes each, that is 4.2 GB before indexes, storage overhead or replicas. Mean arrival rate is about 23 new operations per second. A tenfold peak means about 230 new claims per second plus replay lookups. Measure contention per account as well as aggregate throughput.

Partition by account to keep a task and receipt together. Region failover must preserve the receipt history before another region accepts writes. Otherwise a replay can become a new operation. Track replay rate, conflicting payloads, lock wait time, oldest retained receipt and commit latency. Alert on cleanup lag and sudden increases in conflicts.

## Failure beyond the database

Suppose the task also triggers an email. Sending inside the transaction does not make the email reversible. Insert an outbox event with a stable event ID in the same transaction. A worker sends it later. If the worker dies after the send but before recording success, the provider must recognize the same ID or duplicate messages are possible. State the limit of the guarantee explicitly.

## Interview questions

### What happens when a phone comes back after eight days?

With seven days of receipts the server may have forgotten the key. Reconcile by a durable client task ID, retain keys longer or require explicit confirmation for stale pending writes. A shorter retry policy alone cannot recover lost evidence.

### Can a cache replace the receipt table?

A cache can accelerate successful replays. Eviction or an independent crash can erase the only evidence of a commit, so correctness must survive a cache miss.

### Should every error be stored?

Distinguish a completed business decision from a transient infrastructure error. Returning a permanent replay of a temporary timeout prevents recovery. Document whether business rejections consume the key and how clients can retry after correcting input.

## Revision

Persist intent before transmission. Scope keys to the caller and operation. Compare the normalized payload. Commit the local effect and receipt together. Test concurrent duplicates, changed bodies, dropped responses and expired keys. Every external effect needs its own recovery contract.
