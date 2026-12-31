{"id": "hld-backups", "p": "system", "g": "Production", "title": "Backups", "level": "Intermediate", "tags": ["Demonstrate recovery by opening a separate restored database", "Production"], "prerequisites": "Transactions, durable storage and recovery objectives", "related": ["hld-dr", "hld-wal"], "sources": {"SQLite · Online Backup API": "https://www.sqlite.org/backup.html", "sqlite3 — DB-API 2.0 interface for SQLite databases — Python 3.15.3 documentation": "https://docs.python.org/3/library/sqlite3.html", "AWS · Disaster recovery options in the cloud": "https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html"}, "date": "2027-01-01"}

## Demonstrate recovery by opening a separate restored database

A task tracker reports a successful nightly copy. A month later an accidental deletion reveals that the copied file contained a partial database state and the restore script expects an older schema. A successful copy tells us that bytes moved. A usable backup must represent a consistent point and support recovery of the application data that matters.

A full backup gives a base independent of earlier copies. An incremental backup records changes since another recovery point and may require several predecessors. A differential backup commonly includes changes since the last full copy. Transaction logs can support recovery to a finer point if the chain is complete. A replica provides a current alternative copy and may promptly reproduce accidental deletions. Preserved history serves a different purpose.

```dot
"Task deletion" -> "Live database"
"Live database" -> "Synchronized replica"
"Synchronized replica" -> "Same missing tasks"
```

## Plan the restore before choosing retention

Capture a consistent state using the database's supported backup mechanism. A SQLite database can have committed state in a write-ahead log. Copying only its main file while it is active may omit recent changes. The online backup API coordinates the copy with the database engine. Store a protected manifest `backup(id,source,schema,point,size,integrityReference)` and link required application versions and external objects.

An authorized `POST /restore-tests` creates a new isolated location. Verify the stored integrity reference, open the restored database with a compatible engine, check structural integrity and relational constraints and execute representative application reads. `GET /restore-tests/{id}` records evidence and elapsed time. Keep test restores away from production email, payment and synchronization integrations.

```dot
"Live database" -> "Consistent snapshot"
"Consistent snapshot" -> "Protected history"
"Protected history" -> "Isolated restore"
"Isolated restore" -> "Engine checks"
"Engine checks" -> "Application invariants"
```

## Worked example

A weekly 80 GB base plus six 4 GB incremental copies consumes 104 GB per independent week before compression. Four nonoverlapping weekly chains require 416 GB. At 100 MB/s the latest full chain needs at least 1,040 seconds to transfer before applying changes and validating. During a peak 10 MB/s change rate a one-hour interruption creates 36 GB of additional history to ship. Daily averages alone can understate recovery traffic.

The program uses three separate SQLite files in a temporary directory. It takes an online snapshot, deletes a current fixture row, restores the preserved snapshot to a fresh destination and checks both physical integrity and a domain invariant.

## Implementation

Save as `hld-backups.py` and run `python hld-backups.py` with Python 3.11 or newer.

```python
from contextlib import ExitStack, closing
from pathlib import Path
from tempfile import TemporaryDirectory
import sqlite3

with TemporaryDirectory() as folder, ExitStack() as resources:
    def open_db(name):
        db = sqlite3.connect(Path(folder) / name)
        return resources.enter_context(closing(db))

    live = open_db("live.db")
    live.execute("PRAGMA journal_mode=WAL")
    live.executescript("""
    PRAGMA user_version=3;
    CREATE TABLE lists(id INTEGER PRIMARY KEY);
    CREATE TABLE tasks(id INTEGER PRIMARY KEY, owner INTEGER REFERENCES lists(id));
    INSERT INTO lists VALUES(10);
    INSERT INTO tasks VALUES(1,10),(2,10);
    """)
    backup = open_db("copy.db")
    live.backup(backup)
    with live:
        live.execute("DELETE FROM tasks WHERE id=2")
    restored = open_db("restored.db")
    backup.backup(restored)
    assert restored.execute("PRAGMA integrity_check").fetchone() == ("ok",)
    assert restored.execute("PRAGMA foreign_key_check").fetchall() == []
    assert restored.execute("PRAGMA user_version").fetchone() == (3,)
    def task_ids(db):
        return [r[0] for r in db.execute("SELECT id FROM tasks ORDER BY id")]
    assert task_ids(restored) == [1, 2] and task_ids(live) == [1]
    print("live", task_ids(live))
    print("restored", task_ids(restored))
```

```text
live [1]
restored [1, 2]
```

## Reading the result

The live copy reflects the later deletion while the restored copy contains both original tasks. Checking only that the restored file opened would miss a consistent but incomplete dataset. A full backup transfers work proportional to database size. Temporary restore space, indexes and concurrent writes add overhead. The exercise uses the same machine for clarity and offers no protection against host loss.

Keep copies in independent failure domains with restricted deletion permissions, encryption and separate recovery access. Monitor the newest verified point, failed jobs, missing links, schema compatibility and elapsed restore time. Apply retention and deletion policies to test copies too. Use snapshots for quick recovery and log replay when finer granularity is needed.

## Interview questions

### Why keep older generations after a newer backup succeeds?

A logical error may have been present for days before detection. Multiple protected points allow recovery from before the incident.

### Does a clean integrity check prove every user record exists?

It checks physical consistency. Application-level reconciliation with expected counts, relationships and known records is still required.

### What if an incremental predecessor is unavailable?

Dependent increments may be unusable. Recover from another verified chain or an earlier complete point and report the resulting loss window honestly.

## Revision

Capture a consistent point, protect every dependency and restore separately. Verify both engine integrity and the application behavior users depend on.
