{"id": "analysis-plan", "p": "analysis", "g": "Data analysis", "module": "SQL for analysts", "title": "Query plans for analytical workloads", "level": "Advanced", "tags": ["Read the plan behind a learner history query", "SQL for analysts"], "prerequisites": "Composite keys, ordering and range filters", "related": ["analysis-query", "analysis-spine"], "sources": {"EXPLAIN QUERY PLAN": "https://www.sqlite.org/eqp.html", "Query Planning": "https://www.sqlite.org/queryplanner.html", "CREATE INDEX": "https://www.sqlite.org/lang_createindex.html", "sqlite3 — DB-API 2.0 interface for SQLite databases — Python 3.12.16 documenta": "https://docs.python.org/3.12/library/sqlite3.html"}, "date": "2027-01-01", "project": true}

## Read the plan behind a learner history query

An analyst needs the most recent observations for one learner during an investigation. On sixteen records almost any query feels immediate. On a much larger history, reading every record and sorting a small match set for every request can dominate the workload. Before adding an index, identify exactly what the query asks the database to find and order.

A query plan describes a strategy the optimizer chooses to produce the requested rows. SQLite's EXPLAIN QUERY PLAN reports high-level steps. A SCAN can indicate a walk through an entire table or index. A SEARCH identifies access to a subset. A temporary B-tree for ordering indicates extra sorting work. The text is diagnostic and can change between SQLite releases.

## Combine selection and order

The query fixes uid, restricts started to a half-open UTC interval and returns started and seconds ordered by time. A composite B-tree index on uid, started and seconds arranges one learner's entries together and orders those entries by time. Both selected values are available in the index. Such an index is covering for this query. If two openings share a timestamp, seconds is also an explicit secondary sort key.

The diagram contrasts a scan with an indexed range walk. A lookup still pays the cost of returning every matching row. A report over nearly the whole table can favor a scan even when a selective lookup benefits from an index.

```dot
"History request" -> "Read all" [label="no useful index"]
"Read all" -> "Sort matches" [label="temporary order"]
"History request" -> "Seek learner" [label="uid then time"]
"Seek learner" -> "Ordered results" [label="range walk"]
"Sort matches" -> "Ordered results" [label="same values"]
```

## Worked example

Build 1,000 synthetic copies of the sixteen-row activity table, namespacing the learner IDs by copy number. These are artificial scale records. They add no evidence about real behavior. For copy 17, learner L1 has four observations over three weeks. The interval from May 4 up to May 11 returns only the two May 4 entries. The 360-second session at May 11 09:00 is outside the window.

With no index on the new table SQLite can inspect 16,000 records to discover those two. A matching index can locate the start of the range and walk the entries until the end bound. Compare the actual plan and verify that the answers are identical.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-plan` and add `study.py`, `clean.py`, `warehouse.py` from `course/examples/_shared`. Use SQLite 3.37 or newer via Python's sqlite3 module. The examples were checked with SQLite 3.45.3. The database lives only in memory. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
['SCAN history', 'USE TEMP B-TREE FOR ORDER BY']
['SEARCH history USING COVERING INDEX by_learner (uid=? AND started>? AND started<?)']
[('2026-05-04T09:00:00Z', 600), ('2026-05-04T11:00:00Z', 300)]
```

## Reading the result

Compare the two plans on the tested SQLite version. The second can serve the projection without reading the base table. No elapsed-time claim follows from those lines. Measure representative cold and warm requests, write costs and storage before retaining the index. The lab captures the plan text so an engine upgrade may require reviewing a changed snapshot.

Wrapping started in a date function can prevent the existing index from narrowing its timestamp range. Here consistently formatted UTC strings permit direct comparisons. Mixed offsets would require normalization first.

## Interview questions

### Why put uid first?

This lookup fixes one learner and ranges over time. A date-only export has a different access pattern and may need a time-leading index.

### Does SEARCH guarantee a fast report?

A range can still contain millions of rows. Examine selectivity, rows returned, sorting and client transfer. Measure timings separately.

### What can break the covering property?

Selecting a new field outside the index can require table lookups. Compare the added read cost with the storage and write overhead of making the index wider.

## Revision

Inspect the actual plan. Align the key order with the filter and sort. Compare outputs before timing and measure write overhead.
