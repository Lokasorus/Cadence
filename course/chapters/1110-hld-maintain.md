{"id": "hld-maintain", "p": "system", "g": "Fundamentals", "title": "Maintainability", "level": "Intermediate", "tags": ["Change a live schema without breaking older servers", "Fundamentals"], "prerequisites": "Schema migrations, transactions and deployment versions", "related": ["hld-mono", "hld-reliability"], "sources": {"Google SRE · Simplicity": "https://sre.google/sre-book/simplicity/", "Google SRE · Software engineering": "https://sre.google/sre-book/software-engineering-in-sre/", "sqlite3 — DB-API 2.0 interface for SQLite databases — Python 3.15.3 documentation": "https://docs.python.org/3/library/sqlite3.html"}, "date": "2026-12-31"}

## Change a live schema without breaking older servers

A library has always stored a loan duration in days. The product now needs hourly loans for lab equipment. Multiplying existing values by 24 is easy. The difficult part is that old servers, scheduled jobs and cached clients can remain active while a new version rolls out. Maintainability is visible in how safely the team can make this change, diagnose mistakes and reverse a release.

Scope the migration to fixed durations. A day means 24 hours here. A calendar deadline in a local time zone is a different requirement. Keep `GET /v1/policies/{id}` stable for existing clients and introduce a versioned hours field for new clients. Only authorized librarians may change a policy. Audit the actor and previous value without exposing unrelated borrower data.

## Identify the compatibility window

A direct rename from days to hours leaves old readers asking for a missing column. Reusing the old name with new units is worse because the query succeeds and gives a plausible wrong answer. Begin by adding a nullable hours column to `policy(id,days)`. Preserve days as the authority until every old writer is retired or an equivalent database rule keeps both values synchronized.

```dot
"Version 1" -> "days"
"Version 2" -> "hours"
"Rename in place" -> "Version 1 fails"
```

Deploy a compatible writer that updates both values atomically for whole-day durations. Once older writers are gone, backfill in small transactions and compare columns. Switch reads behind a reversible release setting. Monitor differences before enabling durations such as 36 hours. At that point a days-only client cannot express the policy exactly. Restrict those new records to capable clients or retire the old interface before allowing the change.

```dot
"Old and new readers" -> "Days authoritative"
"Days authoritative" -> "Retire old writers"
"Retire old writers" -> "Backfill and compare"
"Backfill and compare" -> "Read hours"
"Read hours" -> "Retire days contract"
```

## Worked example

Assume ten million policy assignments. A four-byte integer per row adds 40 MB of logical values before engine overhead. At 500 rows per second a backfill takes 20,000 seconds, roughly 5 hours 33 minutes. With 200 bytes of replication traffic per changed row the job adds 100 KB/s. If ordinary writes peak at 800/s and safe capacity is 1,100/s, throttle the backfill to 300/s or less during that period.

The example stages two rows, runs an idempotent backfill twice and reproduces an old writer updating only days. The audit detects why a zero count of missing values is insufficient.

## Implementation

Save as `hld-maintain.py` and run `python hld-maintain.py` with Python 3.11 or newer.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE policy(id INTEGER PRIMARY KEY,days INTEGER NOT NULL);
INSERT INTO policy VALUES(1,7),(2,14);
ALTER TABLE policy ADD COLUMN hours INTEGER;
""")

def backfill():
    with db:
        return db.execute("UPDATE policy SET hours=24*days WHERE hours IS NULL").rowcount

def drift():
    return db.execute("""SELECT id FROM policy
                         WHERE hours IS NULL OR hours<>24*days ORDER BY id""").fetchall()

def compatible_write(key, hours):
    if hours <= 0 or hours % 24:
        raise ValueError("old clients cannot represent this duration")
    with db:
        db.execute("UPDATE policy SET days=?,hours=? WHERE id=?",
                   (hours // 24, hours, key))

print("backfills", backfill(), backfill())
with db:
    db.execute("UPDATE policy SET days=8 WHERE id=1")
print("drift", drift())
assert backfill() == 0
compatible_write(1, 192)
assert not drift()
try:
    compatible_write(1, 36)
except ValueError as error:
    print(error)
print(db.execute("SELECT * FROM policy ORDER BY id").fetchall())
```

```text
backfills 2 0
drift [(1,)]
old clients cannot represent this duration
[(1, 8, 192), (2, 14, 336)]
```

## Reading the result

Two rows change initially and zero on replay. The stale value survives a null-only backfill. After identifying days as the current authority, the compatible writer restores agreement at 192 hours. Rejecting 36 hours demonstrates that rollback safety imposes a real temporary product constraint.

A full consistency scan costs O(n). Use indexed primary-key ranges with checkpoints to bound locks and restart work. On live data make each repair conditional on the version observed, or calculate the replacement directly from the authoritative row within the update. Stop or slow migration when replica lag or request latency climbs. Keep old columns until usage telemetry includes background tasks and an agreed rollback period has elapsed.

## Interview questions

### Why keep a temporary dual write inside one transaction?

Both representations describe the same policy. A failure between separate commits can leave two independently valid but inconsistent durations.

### What makes this migration observable?

Report remaining nulls, conflicting values, backfill progress and reads by client version. A single progress percentage cannot distinguish copied data from correct data.

### Can you always roll back by redeploying old code?

Once a 36-hour policy exists the old representation loses information. After crossing that boundary prepare a compatible forward fix or temporarily disable unsupported operations while preserving exact values.

## Revision

Name the source of truth in every phase. Expand the schema, move writers, verify data and retire old contracts only when their users are gone.
