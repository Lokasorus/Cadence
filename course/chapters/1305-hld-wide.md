{"id": "hld-wide", "p": "system", "g": "Databases", "title": "Wide column", "level": "Intermediate", "tags": ["Build a device timeline from a partition key and a clustering order", "Databases"], "prerequisites": "Composite keys, partitioning and range queries", "related": ["hld-keyvalue", "indexes"], "sources": {"Introduction | Apache Cassandra Documentation": "https://cassandra.apache.org/doc/latest/cassandra/developing/data-modeling/intro.html", "Understand Data Models - Azure Architecture Center | Microsoft Learn": "https://learn.microsoft.com/en-us/azure/architecture/guide/technology-choices/data-store-overview"}, "date": "2026-12-31"}

## Build a device timeline from a partition key and a clustering order

A lab dashboard asks for the most recent measurements of one sensor over a time interval. A wide-column design often starts from this exact query. A partition key determines which group of records is addressed together. Clustering columns order records within that group. This layout is different from an analytical column-oriented file format that stores values column by column for large scans.

A naive table partitions only by device. One sensor reporting every second accumulates more than 31 million samples in a year. Even if other devices spread evenly across nodes, that partition keeps growing. A time bucket limits the number of rows visited and the size of each partition. Smaller buckets create more requests for long-range reads.

```dot
"Device 7" -> "One growing partition"
"One growing partition" -> {"January" "June" "December"}
```

## Model the query before the table

Use `reading((tenant,device,day),timestamp,event_id,value)` with timestamp descending and a stable event ID as tie-breaker. Derive day from the event timestamp in UTC. `POST /devices/{id}/samples` authorizes the device, validates time bounds and writes an immutable sample under a stable key. Repeating the exact same sample is harmless under an upsert policy. Reject conflicting payloads or define how corrections work.

`GET /devices/{id}/samples?from=…&until=…` enumerates only overlapping day buckets and reads the requested slice in each. Iterate newest day first. For a facility-wide alarm dashboard, build a different projection keyed by facility and time. A query across arbitrary devices cannot efficiently use a single-device partition layout. Update that projection from a replayable stream and monitor lag.

```dot
"Device 7" -> {"Day 12" "Day 13"}
"Day 12" -> "23:59:59"
"Day 13" -> "00:00:02"
"Day 13" -> "00:00:01"
"Newest first" -> "Day 13"
```

## Worked example

At two samples/s and 100 bytes per stored sample, one device-day has 172,800 rows and about 17.28 MB of raw data. With 5,000 devices, ingestion is 10,000 samples/s or 1 MB/s before protocol overhead. Thirty days require 2.592 TB before indexes and replicas. A sensor emitting 200 samples/s may need hourly buckets instead.

Use integer seconds since a fixed UTC epoch. The interval [86399,86403) crosses midnight. Two samples have identical timestamps but different event IDs. The example uses SQLite to demonstrate partition selection and ordered slices locally. It does not model a Cassandra cluster.

## Implementation

Save as `hld-wide.py` and run `python hld-wide.py` with Python 3.11 or newer.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("""CREATE TABLE reading(
    device INTEGER, day INTEGER, ts INTEGER, event INTEGER, value INTEGER,
    PRIMARY KEY(device,day,ts DESC,event DESC)) WITHOUT ROWID""")

def record(device, ts, event, value):
    db.execute("""INSERT INTO reading VALUES(?,?,?,?,?)
                  ON CONFLICT(device,day,ts,event) DO NOTHING""",
               (device,ts//86400,ts,event,value))

def timeline(device, start, end, limit):
    if start >= end or limit <= 0:
        return []
    output = []
    for day in range((end-1)//86400, start//86400-1, -1):
        output.extend(db.execute("""SELECT ts,event,value FROM reading
             WHERE device=? AND day=? AND ts>=? AND ts<?
             ORDER BY ts DESC,event DESC LIMIT ?""",
             (device,day,start,end,limit-len(output))))
        if len(output) == limit:
            break
    return output

for ts, event in [(86398,1),(86399,2),(86401,3),(86401,4),(86403,5),(86401,4)]:
    record(7,ts,event,10*event)
print(timeline(7,86399,86403,10))
print(timeline(7,86399,86403,2))
assert timeline(7,86399,86400,5) == [(86399,2,20)]
assert timeline(8,0,86403,10) == []
```

```text
[(86401, 4, 40), (86401, 3, 30), (86399, 2, 20)]
[(86401, 4, 40), (86401, 3, 30)]
```

## Reading the result

The first read returns events four, three and two. The duplicate event appears once. The end timestamp is exclusive. Subtracting one second before selecting the last day avoids querying the next bucket when the interval ends exactly at midnight. The smaller limit stops before visiting the older bucket.

This single-tenant fixture assumes trusted immutable events and ignores repeats at the same key. A production ingestion path must detect conflicting values if they are possible. With b touched partitions and k results, the query performs b indexed seeks plus scanning k rows. Cap requested spans and concurrent partition reads. Handle late arrivals using event time and reconcile projections after failures. Watch partition size percentiles and the busiest individual device.

## Interview questions

### Why include an event ID when timestamps are ordered?

Two legitimate samples can share the same timestamp resolution. A unique tie-breaker keeps both and lets a continuation cursor identify an exact position.

### Do smaller buckets fix a device that overloads one writer?

They cap historical partition size. All current writes can still target the same bucket. A deterministic stripe can spread concurrent writes at the cost of merging several ordered slices on read.

### What happens when a report needs a new access pattern?

Design a projection keyed for that report. Backfill it from the authoritative history and apply subsequent events idempotently. Verify completeness before changing readers and account for additional storage and repair work.

## Revision

Choose a partition key from the lookup, choose clustering order from the page and size buckets from actual event rates.
