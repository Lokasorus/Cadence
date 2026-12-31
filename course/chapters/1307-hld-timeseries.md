{"id": "hld-timeseries", "p": "system", "g": "Databases", "title": "Time series", "level": "Intermediate", "tags": ["Repair a time bucket when a sensor reports late", "Databases"], "prerequisites": "Event timestamps, grouping and aggregate functions", "related": ["hld-wide", "aggregates", "hld-metrics"], "sources": {"Tiger Data · Understand hypertables": "https://www.tigerdata.com/docs/learn/hypertables/understand-hypertables", "Understand Data Models - Azure Architecture Center | Microsoft Learn": "https://learn.microsoft.com/en-us/azure/architecture/guide/technology-choices/data-store-overview", "sqlite3 — DB-API 2.0 interface for SQLite databases — Python 3.15.3 documentation": "https://docs.python.org/3/library/sqlite3.html"}, "date": "2026-12-31"}

## Repair a time bucket when a sensor reports late

An equipment dashboard shows average temperature by minute. During a brief disconnection a sensor stores readings locally and uploads them after reconnecting. Grouping by arrival time places old measurements in the current minute and can invent a spike. Grouping by event time preserves when the measurement occurred but creates a new problem. A minute already shown on the dashboard can change.

A time series associates a measurement with a timestamp and dimensions identifying its source. Keep the device and measurement type as series dimensions. A distinct request ID per sample is useful for deduplication but usually a poor series label because it creates a separate series for every event. Record ingestion time separately for delay monitoring.

```dot
"Measured at 10:00:58" -> "Offline buffer"
"Offline buffer" -> "Received at 10:01:12"
"Received at 10:01:12" -> "Wrong arrival bucket"
```

## Store enough information to repair an aggregate

Use `sample(device,event_id,event_time,value)` and `minute(device,start,total,count)`. A write checks device ownership and a stable event identity. For a new sample compute the start of its UTC minute, insert the raw observation and increment the total and count in one transaction. A duplicate contributes nothing. Return an error for a conflicting reuse of an ID. A correction to an existing measurement needs an explicit revision and adjustment of the old contribution.

`GET /devices/{id}/minutes` returns the sum divided by count for each requested interval. Missing buckets represent missing evidence. Do not silently plot them as zero. The average here weights each observation equally. A physical time-weighted average requires additional assumptions about values between observations.

```dot
"Incoming sample" -> "Unique event check"
"Unique event check" -> "Raw history" [label="new"]
"Raw history" -> "Bucket by event time"
"Bucket by event time" -> "Update sum and count"
"Update sum and count" -> "Dashboard"
```

## Worked example

Receive values 10 and 20 in minute zero. The average is 15. Receive 90 in minute one and then a delayed 30 whose event timestamp is second 58. Minute zero becomes 20. The average over all four observations is 37.5. Averaging the two minute means produces 55 and overweights the sparsely sampled minute.

Assume 1,000 devices, one reading/s and 64 bytes per record. Ingress is 64 KB/s, doubling to 128 KB/s during a twofold replay burst. Raw storage is about 5.53 GB/day. At 32 bytes per device-minute, the daily summary needs about 46 MB before indexes. Retention must leave enough raw history for the promised correction horizon.

## Implementation

Save as `hld-timeseries.py` and run `python hld-timeseries.py` with Python 3.11 or newer.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE sample(device TEXT,event INTEGER,ts INTEGER,v INTEGER,
                    PRIMARY KEY(device,event));
CREATE TABLE minute(device TEXT,start INTEGER,total INTEGER,n INTEGER,
                    PRIMARY KEY(device,start));
""")

def ingest(device, event, ts, value):
    with db:
        change = db.execute("""INSERT INTO sample VALUES(?,?,?,?)
                               ON CONFLICT(device,event) DO NOTHING""",
                            (device,event,ts,value))
        if not change.rowcount:
            previous = db.execute("SELECT ts,v FROM sample WHERE device=? AND event=?",
                                  (device,event)).fetchone()
            if previous != (ts,value):
                raise ValueError("conflicting sample")
            return
        db.execute("""INSERT INTO minute VALUES(?,?,?,1)
                      ON CONFLICT(device,start) DO UPDATE
                      SET total=minute.total+excluded.total,n=minute.n+1""",
                   (device,ts//60*60,value))

for event, ts, value in [(1,3,10),(2,40,20),(3,62,90),(4,58,30),(4,58,30)]:
    ingest("A",event,ts,value)
print(db.execute("SELECT start,total*1.0/n FROM minute ORDER BY start").fetchall())
avg = db.execute("SELECT sum(total)*1.0/sum(n) FROM minute").fetchone()[0]
print(avg)
assert avg == db.execute("SELECT avg(v) FROM sample").fetchone()[0]
try:
    ingest("A",4,58,99)
except ValueError as exc:
    print(exc)
```

```text
[(0, 20.0), (60, 90.0)]
37.5
conflicting sample
```

## Reading the result

The delayed event corrects the original minute and a replay leaves both summaries unchanged. The independent average over raw samples verifies the rollup. Integer totals simplify the demonstration. Use suitable precision and overflow bounds for long windows. A time-partitioned deployment can prune chunks outside the query interval and drop expired chunks efficiently.

Indexed insertion and rollup updates use logarithmic index operations. Reading k summary rows requires a seek and a scan of those rows. Batch or partition updates when one summary row becomes a lock hotspot. Define how late is too late and expose a provisional period on charts. Monitor arrival delay percentiles, dropped records and mismatches between rebuilt and stored summaries.

## Interview questions

### Why retain total and count instead of just average?

Together they preserve each group's weight and allow exact merging under the specified arithmetic. An average alone loses how many measurements contributed.

### What does a watermark mean here?

It is an estimate or guarantee of event-time progress under the chosen lateness policy. Results before it may be treated as final for a specific workflow. Events beyond the allowed delay still need a documented rejection or repair path.

### How would you repair after a rollup worker outage?

Use a durable checkpoint to identify missing event ranges. Recompute affected buckets from deduplicated raw records and publish replacements under a consistent cutoff. Coordinate concurrent arrivals so the rebuild cannot erase newer increments.

## Revision

Separate event time from ingestion time. Deduplicate before aggregating and retain enough state to merge and repair windows.
