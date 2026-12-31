{"id": "hld-write-behind", "p": "system", "g": "Caching", "title": "Write-behind", "level": "Advanced", "tags": ["Acknowledge progress before updating the reporting table", "Caching"], "prerequisites": "Durable queues, idempotent replay and checkpoints", "related": ["hld-write-through", "hld-wal", "mc-pubsub"], "sources": {"Ehcache · Cache loaders and writers": "https://www.ehcache.org/documentation/3.10/writers.html", "Oracle Coherence · Caching data sources": "https://docs.oracle.com/en/middleware/standalone/coherence/14.1.1.0/develop-applications/caching-data-sources.html", "SQLite · Write-ahead logging": "https://www.sqlite.org/wal.html"}, "date": "2027-01-01"}

## Acknowledge progress before updating the reporting table

An online course player emits progress updates several times per second. A reporting database needs only the latest position for each learner and lesson. Storing every scrub and pause independently can dominate write traffic. Write-behind accepts an update into a faster layer and persists it to the backing table later. The advantage depends on how many updates can be combined and what an accepted write promises.

A memory-only queue can lose acknowledged progress when a process restarts. This example requires acknowledged changes to survive worker restarts, so acceptance includes a durable local journal entry. The later reporting table can lag. The journal is part of the write authority until the backing store catches up. A local journal does not by itself tolerate loss of a machine or its disk.

```dot
"Player" -> "In-memory queue"
"In-memory queue" -> "Acknowledge"
"In-memory queue" -> "Crash before flush"
"Crash before flush" -> "Accepted progress lost"
```

## Decide which events can be combined

`PUT /lessons/{id}/position` checks the learner and records a server-ordered revision with the new position. Store `pending(learner,lesson,revision,position)` and `report(learner,lesson,revision,position)`. A worker selects the highest revision per key, applies it only if newer and acknowledges the processed prefix. Position itself must not determine ordering. A student can intentionally rewind from minute 40 to minute 15.

An immediate `GET` for the learner can consult the newest pending revision as well as the reporting value. An analytics query may deliberately read only the delayed projection. An event recording a completed exam or earning a credit cannot be collapsed merely because a later position arrived. Separate immutable events from replaceable state.

```dot
"Save position" -> "Durable journal"
"Durable journal" -> "Acknowledge"
"Durable journal" -> "Select newest revision"
"Select newest revision" -> "Conditional report update"
"Conditional report update" -> "Remove processed prefix"
```

## Worked example

Queue positions 10, 40 and 15 at revisions one through three. Apply the newest position and interrupt the worker before journal cleanup. Add revision four at 21. Replaying the earlier batch should remove only revisions through three. The last revision must stay pending.

At 5,000 updates/s of 120 bytes, the queue receives 600 KB/s before storage overhead. A ten-minute reporting outage accumulates 360 MB of raw journal data. If coalescing reduces ten updates to one on average, the steady reporting write rate is 500/s. Monitor this ratio because it collapses toward one when every update belongs to a different key.

## Implementation

Save as `hld-write-behind.py` and run `python hld-write-behind.py` with Python 3.11 or newer.

```python
from tempfile import TemporaryDirectory
from pathlib import Path
from contextlib import closing
import sqlite3

def flush(db, through, interrupt=False):
    row = db.execute("""SELECT rev,pos FROM pending WHERE rev<=?
                        ORDER BY rev DESC LIMIT 1""", (through,)).fetchone()
    if not row:
        return
    with db:
        db.execute("""INSERT INTO report VALUES(1,?,?)
                      ON CONFLICT(id) DO UPDATE SET rev=excluded.rev,pos=excluded.pos
                      WHERE excluded.rev>report.rev""", row)
    if interrupt:
        return
    with db:
        db.execute("DELETE FROM pending WHERE rev<=?", (row[0],))

with TemporaryDirectory() as folder:
    path = Path(folder) / "progress.db"
    with closing(sqlite3.connect(path)) as db:
        db.executescript("""
        CREATE TABLE pending(rev INTEGER PRIMARY KEY,pos INTEGER);
        CREATE TABLE report(id INTEGER PRIMARY KEY,rev INTEGER,pos INTEGER);
        INSERT INTO pending VALUES(1,10),(2,40),(3,15);
        """)
        flush(db, 3, interrupt=True)
    with closing(sqlite3.connect(path)) as db:
        with db:
            db.execute("INSERT INTO pending VALUES(4,21)")
        flush(db, 3)
        print(db.execute("SELECT rev,pos FROM report").fetchall())
        print(db.execute("SELECT * FROM pending").fetchall())
        flush(db, 4)
        print(db.execute("SELECT rev,pos FROM report").fetchall())
        assert db.execute("SELECT count(*) FROM pending").fetchone()[0] == 0
```

```text
[(3, 15)]
[(4, 21)]
[(4, 21)]
```

## Reading the result

The report contains 15 after replay, even though 40 was the largest position. The pending table still contains revision four. The final flush writes 21. Both tables are in one SQLite file to make the failure boundary repeatable. They intentionally commit separately. Reopening after a controlled interruption tests replay logic, not recovery from disk loss.

Selecting a high-water entry through an ordered key costs O(log n). Deleting k processed rows incurs work proportional to the affected records and their indexes. In production partition by owner and lesson, ensure revision ordering is stable across writers and avoid one global deletion watermark across independent streams. Monitor oldest unflushed age, replay errors and disk headroom. Apply admission control before journal capacity is exhausted.

## Interview questions

### Why remove entries after the report commit?

Deleting first could erase the last record of an accepted change before its effect became durable. Committing first leaves a possible replay, which the version predicate handles.

### What happens when the reporting database stays offline?

The queue grows until retention or storage limits intervene. Specify a durable capacity budget and a refusal or degraded mode. Never advertise saved progress after silently dropping the only copy.

### How would a rewind from a second device interact with offline updates?

Choose an ordering policy for cross-device edits and preserve a base revision. A delayed old device should not automatically override an intentional reset. Surface conflicts or separate playback position from maximum completion.

## Revision

Write-behind moves durability and freshness obligations to the journal. Coalesce only replaceable state and clean up exactly the committed prefix.
