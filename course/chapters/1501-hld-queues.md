{"id": "hld-queues", "p": "system", "g": "Messaging", "title": "Queues", "level": "Beginner", "tags": ["Recover an export when its worker disappears", "Messaging"], "prerequisites": "FIFO ordering, durable writes and worker processes", "related": ["hld-throughput", "hld-write-behind", "mc-scheduler"], "sources": {"Python · queue": "https://docs.python.org/3/library/queue.html", "Amazon SQS · Visibility timeout": "https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html", "AWS · At-least-once delivery": "https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/standard-queues-at-least-once-delivery.html"}, "date": "2027-01-01"}

## Recover an export when its worker disappears

A student requests a large attendance export. The HTTP connection times out after thirty seconds even though the worker needs ninety seconds to finish. Retrying the request starts another export. A queue lets the API acknowledge a durable job and return a handle while a worker finishes it later. The user still needs a way to see whether the job was accepted, started, retried or completed.

A producer submits a work item. A consumer claims it. A competing consumer should not receive the same live claim under the intended queue contract. Simply deleting a message as soon as a worker takes it loses the obligation if the process exits. Keeping the item visible during processing can cause needless simultaneous execution. A temporary lease gives a worker time to act while preserving recovery.

```dot
"Request" -> "Start export"
"Start export" -> "HTTP timeout"
"HTTP timeout" -> "Retry creates duplicate"
"Start export" -> "Original still running"
```

## Separate job identity and delivery identity

`POST /exports` accepts a request key scoped to the authenticated owner and commits `job(id,owner,state,lease_until,generation,result)`. A unique operation key returns the existing ID on a retry. A worker claims one eligible row, sets a deadline and increments its delivery generation. `GET /exports/{id}` checks ownership and returns the durable state. The job ID survives redelivery. The generation changes each time a new worker becomes responsible.

When publishing the result, compare the active generation and lease deadline in the same atomic operation. A slow worker with an expired claim cannot acknowledge a replacement's work. If the export is stored separately, use a unique output version and publish its reference conditionally. Delete unreachable temporary files after a safe interval. A lease cannot erase a side effect that already crossed into another system.

```dot
"Accepted job" -> "Claim generation 1"
"Claim generation 1" -> "Lease expires"
"Lease expires" -> "Claim generation 2"
"Claim generation 2" -> "Commit file reference"
"Old worker returns" -> "Reject old generation"
```

## Worked example

Job one is claimed at second zero with a ten-second lease. At second nine no other worker can claim it. At ten a new worker gets generation two. A late completion using generation one fails. The new worker publishes the result. A subsequent submission using the same job ID must leave the completed job unchanged.

Suppose requests peak at 60 jobs/s for one minute while workers finish 40/s. Queue depth grows by 1,200. At 500 bytes per job that adds 600 KB of job payload. If arrivals return to 20/s, draining the excess needs another minute. At 2 MB per file the worker fleet writes 80 MB/s while busy. Keep files out of the job message.

## Implementation

Save as `hld-queues.py` and run `python hld-queues.py` with Python 3.11 or newer.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("""CREATE TABLE job(
    id INTEGER PRIMARY KEY, gen INTEGER DEFAULT 0,
    until_s INTEGER DEFAULT 0, result TEXT)""")

def submit(key):
    with db:
        db.execute("INSERT INTO job(id) VALUES(?) ON CONFLICT(id) DO NOTHING", (key,))

def claim(now):
    with db:
        db.execute("BEGIN IMMEDIATE")
        row = db.execute("""SELECT id,gen FROM job WHERE result IS NULL
                            AND until_s<=? ORDER BY id LIMIT 1""", (now,)).fetchone()
        if row is None:
            return None
        key, old = row
        db.execute("UPDATE job SET gen=gen+1,until_s=? WHERE id=?", (now+10,key))
        return key, old+1

def complete(claimed, now, name):
    with db:
        changed = db.execute("""UPDATE job SET result=? WHERE id=? AND gen=?
                                AND result IS NULL AND until_s>?""",
                             (name,*claimed,now))
        return changed.rowcount == 1

submit(1)
first = claim(0)
assert claim(9) is None
second = claim(10)
print(first, second)
print(complete(first,11,"late"), complete(second,12,"ready"))
submit(1)
assert claim(30) is None
print(db.execute("SELECT result FROM job").fetchone()[0])
```

```text
(1, 1) (1, 2)
False True
ready
```

## Reading the result

The first two tuples describe one job and two claims. The false result prevents an old worker from publishing. This single-owner SQLite exercise uses an in-memory table and serializes claims. A durable deployment needs persistent storage, an authoritative clock and a recovery policy for overlong jobs. The predicate can scan O(n) jobs without an appropriate ready-work index. A conditional completion uses an indexed lookup.

Monitor oldest eligible job age, completion time, lease expirations and attempts per job. A lease shorter than normal work triggers repeated processing. An excessively long lease leaves work stranded after a failure. Renew only while the current claim is valid, and stop automatic retries after a defined budget.

## Interview questions

### Does FIFO selection guarantee FIFO completion?

Different workers can take different amounts of time. A later job may complete first, especially when an earlier job needs redelivery. Serialize work per entity if visible order matters.

### Why record a generation instead of checking only the job ID?

The job ID identifies the obligation across retries. A generation identifies the current permission to finish it. An old worker knows the same ID as its replacement.

### When should the API refuse a job?

A queue absorbs a bounded burst. When the oldest wait or projected completion time exceeds the promised deadline, defer, shed optional work or reject before accepting an obligation the service cannot meet.

## Revision

A queue separates acceptance from completion. Preserve the work through worker failure, renew bounded leases and publish results only from the current claim.
