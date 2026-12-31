{"id": "hld-partition", "p": "system", "g": "Databases", "title": "Partitioning", "level": "Intermediate", "tags": ["Prune months from a query and retire old data safely", "Databases"], "prerequisites": "Half-open time ranges and local indexes", "related": ["hld-timeseries", "hld-db-index"], "sources": {"PostgreSQL: Documentation: 19: 5.13. Table Partitioning": "https://www.postgresql.org/docs/current/ddl-partitioning.html", "Query Planning": "https://www.sqlite.org/queryplanner.html"}, "date": "2026-12-31"}

## Prune months from a query and retire old data safely

An audit service keeps a year of activity. Most requests ask for the last two days, while a retention job removes a month at a time. One large table with an index can answer recent queries. Deleting a large fraction of the table row by row can still create substantial log and maintenance work. Range partitioning associates each interval with its own physical data structure under one logical table.

Choose UTC event time as the partition key if the retention policy also uses event time. Each month owns a half-open interval. An event exactly at the start of February belongs to February. A query ending at that instant should not read February. If the policy instead promises a year from ingestion, dropping by event time can erase late arrivals too early.

```dot
"Audit request" -> "All events"
"Retention job" -> "All events"
"All events" -> "Row-by-row removal"
```

## Keep routing and filtering distinct

`POST /events` validates tenant, timestamp and event identity. Store `audit(tenant,event_time,event_id,action)` in the matching interval with a local index supporting tenant and time. Define a duplicate policy across partition boundaries. Some engines require a unique partitioned constraint to include the partition key. If event IDs must be globally unique independently of time, use a separate registry or a suitable identity design.

`GET /audit?from=…&until=…` derives the tenant from authorization. Partition pruning uses interval bounds to eliminate impossible partitions. A local predicate still filters the rows inside every selected partition. Write predicates directly against the partition key where possible and verify the plan. A function wrapping the key may prevent the planner from deriving bounds.

```dot
"Range request" -> "Compare partition bounds"
"Compare partition bounds" -> {"January tail" "February head"}
"January tail" -> "Tenant and time index"
"February head" -> "Tenant and time index"
"Tenant and time index" -> "Ordered results"
```

## Worked example

For a small example use days since January 1 of a non-leap year. January covers [0,31), February [31,59) and March [59,90). The query [30,33) needs January and February. It must exclude day 33. A retention cutoff of day 40 permits removal of January only.

Assume eight million rows/day at 250 bytes. One thirty-day partition holds 60 GB before indexes and copies. A burst of 2,000 writes/s contributes 500 KB/s before logging. At 100 reads/s returning 200 rows each, output is 5 MB/s. The program implements the interval routing contract locally. It uses a calendar directory to show which partitions survive pruning.

## Implementation

Save as `hld-partition.py` and run `python hld-partition.py` with Python 3.11 or newer.

```python
from bisect import bisect_left

calendar = [(0,31,"Jan"),(31,59,"Feb"),(59,90,"Mar")]
parts = {name:[] for _,_,name in calendar}

def route(day):
    for first, last, name in calendar:
        if first <= day < last:
            return name
    raise ValueError("no partition")

for day in range(90):
    parts[route(day)].append(day)

def query(start, end):
    visited, result = [], []
    if start >= end:
        return visited, result
    for first, last, name in calendar:
        if start < last and first < end:
            visited.append(name)
            rows = parts[name]
            result.extend(rows[bisect_left(rows,start):bisect_left(rows,end)])
    return visited, result

print(query(30,33))
print(query(29,31))
print("eligible", [name for _,last,name in calendar if last <= 40])
for start in range(91):
    for end in range(start,91):
        assert query(start,end)[1] == list(range(start,end))
```

```text
(['Jan', 'Feb'], [30, 31, 32])
(['Jan'], [29, 30])
eligible ['Jan']
```

## Reading the result

The overlap predicate excludes two adjacent ranges that share only an endpoint. Binary search inside the ordered day lists then finds the actual boundaries. The test compares every supported interval against an unpartitioned reference. For p partitions, b selected partitions, at most m entries per partition and k output rows, this implementation costs O(p + b log(m+1) + k). A partition directory can itself be indexed.

Precreate future partitions and alert on approaching gaps. Quarantine out-of-policy timestamps and define a path for valid late arrivals. Before detaching an old partition check retention holds, backup requirements, active exports and downstream readers. Detach and drop operations can still need locks. Test them at realistic table sizes.

## Interview questions

### Does partitioning require several machines?

Multiple local tables can divide one logical relation inside one database. Independent database hosts add routing, coordination and recovery concerns beyond local partition management.

### Why might a query by event ID become slower?

Without a time predicate or global lookup structure, the engine may probe every local index. Compare the cost with maintaining a separate event-to-time directory.

### How should a corrected timestamp cross a partition boundary?

Validate the new destination and use a supported atomic row move or a transactional delete and insert. Preserve event identity and update any lookup directory in the same consistency boundary.

## Revision

Align the partition key with the common query and retention boundary. Eliminate impossible partitions, filter remaining rows and verify endpoint behavior.
