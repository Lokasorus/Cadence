{"id": "case-scheduler", "p": "system", "g": "Case studies", "title": "Distributed job scheduler", "level": "Advanced", "tags": ["Recover a scheduled run after a coordinator failover", "Case studies"], "prerequisites": "Distributed leases, queue delivery and durable operation IDs", "related": ["hld-queues", "hld-locks", "hld-outbox"], "sources": {"Google SRE · Distributed periodic scheduling": "https://sre.google/sre-book/distributed-periodic-scheduling/", "AWS Builders’ Library · Leader election": "https://aws.amazon.com/builders-library/leader-election-in-distributed-systems/", "Microservices.io · Transactional outbox": "https://microservices.io/patterns/data/transactional-outbox.html"}, "date": "2027-01-01"}

## Recover a scheduled run after a coordinator failover

Every morning at six a campus service generates one attendance report per department. A scheduler crashes after creating the Monday export request but before updating its local next-run time. Its replacement sees that Monday is due. If it skips Monday an unsubmitted report may disappear. If it simply reissues work the recipient may receive two reports.

This hypothetical distributed scheduler separates a recurring definition, a logical occurrence and a worker attempt. Google's SRE discussion of distributed periodic scheduling highlights the difficulty of coordinating launches around failures. Here the workload is a deterministic export with a stable destination. Uncontrolled external actions require their own recovery contracts.

```dot
"Timer fires" -> "Publish job"
"Publish job" -> "Scheduler crashes"
"Scheduler crashes" -> "Standby sees due timer"
"Standby sees due timer" -> "Publish job"
```

## Materialize the occurrence before dispatch

`POST /schedules` stores `schedule(id,zone,rule,nextUtc,revision,policy)`. Resolve a local calendar rule to actual instants and define daylight-saving behavior for repeated or nonexistent local times. A schedule update declares which future occurrences it replaces. For a periodic UTC job, use `occurrence(schedule,scheduledUtc)` as a unique key. Keep attempt counts separate from this key.

An authorized shard owner finds due schedules through a time index. In one local transaction create missing occurrences, record their dispatch obligations and advance the next due time. A relay can retry delivery. Workers acquire attempts with deadlines and generations. On completion publish to an immutable output path and conditionally install the result under the occurrence ID. `GET /runs/{id}` reads the durable outcome.

Choose a missed-run policy. Catch-up creates every missing occurrence, coalescing creates one summary and skip resumes at the next future slot. A billing-like obligation may require every occurrence, while a cache refresh typically needs only the most recent one. Bound catch-up per scan so a recovering shard cannot monopolize the queue.

```dot
"Due index" -> "Transaction"
"Transaction" -> "Unique occurrences"
"Transaction" -> "Advance next time"
"Unique occurrences" -> "Relay and workers"
"Relay and workers" -> "Guarded result"
"Relay and workers" -> "Retry same occurrence"
```

## Worked example

If 600,000 departments request reports at a common boundary and the pool handles 2,000 starts/s, launch takes at least 300 seconds. An immediate dispatch spike with 500-byte envelopes contains 300 MB. Retaining 600,000 daily 180-byte occurrence rows for 90 days requires 9.72 GB before indexes. Spread flexible schedules in a documented interval and reserve separate capacity for hard deadlines.

The example uses ten-second UTC slots to test catch-up. Each transaction inserts at most two due rows. A crash after insertion but before advancing the schedule rolls back the whole batch. The occurrence table itself acts as a durable dispatch queue.

## Implementation

Save as `case-scheduler.py` and run `python case-scheduler.py` with Python 3.11 or newer.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE schedule(id TEXT PRIMARY KEY,next_due INT,period INT);
CREATE TABLE run(job TEXT,slot INT,state TEXT,PRIMARY KEY(job,slot));
INSERT INTO schedule VALUES('report',10,10);
""")

def scan(now, crash=False):
    with db:
        db.execute("BEGIN IMMEDIATE")
        due, period = db.execute(
            "SELECT next_due,period FROM schedule WHERE id='report'").fetchone()
        created = []
        while due <= now and len(created) < 2:
            db.execute("INSERT INTO run VALUES('report',?,'ready')", (due,))
            created.append(due)
            due += period
        if crash:
            raise RuntimeError("failover")
        db.execute("UPDATE schedule SET next_due=? WHERE id='report'", (due,))
        return created

try:
    scan(35, True)
except RuntimeError:
    assert db.execute("SELECT count(*) FROM run").fetchone() == (0,)
print(scan(35), scan(35), scan(35))
for _ in range(2):
    with db:
        changed = db.execute("""UPDATE run SET state='published'
          WHERE job='report' AND slot=10 AND state='ready'""").rowcount
        print("published transitions", changed)
assert db.execute("SELECT next_due FROM schedule").fetchone() == (40,)
```

```text
[10, 20] [30] []
published transitions 1
published transitions 0
```

## Reading the result

At time 35, slots 10, 20 and 30 are due. The first successful scan takes two. The second takes one. The third finds nothing. Repeating the completion transition changes only one row in total. The example tests a transactional scheduler with one store. Production must also fence shard ownership and make the external output publication recoverable.

With a next-due index, finding d due definitions costs roughly O(log n + d) before creating runs. Observe scheduled-to-start delay, missed slots, stuck attempts and duplicate execution. Require scoped schedule creation and vetted job types. A managed scheduler can reduce controller maintenance when its delivery and catch-up policies fit.

## Interview questions

### Why use scheduled time instead of actual launch time in the key?

A delayed retry has a different launch time but represents the same intended occurrence. The stable slot lets the system reconcile both attempts.

### Can one elected leader eliminate duplicates?

A leader can crash after an effect and before recording it. The next leader still needs a durable occurrence ID and an idempotent destination.

### How would you handle a day of missed refresh jobs?

If refreshes supersede each other, coalesce them and record skipped occurrences for visibility. Use bounded catch-up for workloads where each period has independent value.

## Revision

Persist logical occurrences and the next schedule boundary together. Specify catch-up semantics, fence attempts and inspect launch delay separately from execution time.
