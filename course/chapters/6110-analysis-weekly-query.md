{"id": "analysis-weekly-query", "p": "analysis", "g": "Data analysis", "module": "SQL for analysts", "title": "Build a reusable weekly reporting query", "level": "Advanced", "tags": ["Publish one reusable weekly query with a reconciliation test", "SQL for analysts"], "prerequisites": "Conditional aggregation, calendar boundaries and CTEs", "related": ["analysis-plan", "analysis-workbook", "analysis-audit"], "sources": {"Built-in Aggregate Functions": "https://www.sqlite.org/lang_aggfunc.html", "The WITH Clause": "https://www.sqlite.org/lang_with.html", "sqlite3 — DB-API 2.0 interface for SQLite databases — Python 3.12.16 documenta": "https://docs.python.org/3.12/library/sqlite3.html", "Date And Time Functions": "https://www.sqlite.org/lang_datefunc.html", "SELECT": "https://www.sqlite.org/lang_select.html"}, "date": "2027-01-01", "project": true}

## Publish one reusable weekly query with a reconciliation test

The workbook reports four qualifying events and three active people in week one. A scheduled SQL export must reproduce both values and continue to show a week when the threshold eliminates every observation. A report built only from qualifying rows will quietly drop that week. A report that joins all registered learners to all events can multiply the counts.

Specify the output contract first. Return one row for each of the three complete Monday UTC windows, in chronological order. Include the week start, registrations by week end, accepted event count, qualifying event count, distinct active learners and accepted seconds. A configurable whole-second threshold applies only to the two qualification measures.

## Build each side at reporting grain

Generate week boundaries from the supplied start and stop dates. The caller enforces the fixture coverage and prevents a fourth week with no evidence. Join the activity table to those intervals using a lower inclusive and upper exclusive timestamp. The left join preserves a row for a week without records. Count an actual event key so the retained empty row contributes zero events.

Compute registrations separately from the learners table. The next Monday is excluded from the previous week's population. Attach that count to the weekly measures. The diagram highlights an independent route through the Python activity rules and the workbook controls. A disagreement should stop publication until the differing learner IDs have been identified.

```dot
"UTC weeks" -> "Registration counts" [label="joined before end"]
"UTC weeks" -> "Activity measures" [label="start in interval"]
"Registration counts" -> "Weekly report" [label="one per week"]
"Activity measures" -> "Weekly report" [label="events and people"]
"Weekly report" -> "Release check" [label="compare workbook"]
```

## Worked example

Week two starts May 11. L5 joined that day and belongs in the five-person registered population. L6 joined May 18 and belongs to the following week. The five accepted event durations are 360, 600, 300, 720 and 301. All qualify at the baseline threshold. E09 and E11 share L5. The four unique learners represent 80 percent of registrations by week end.

Across weeks the event counts 4, 5 and 3 and people counts 3, 4 and 2 match the spreadsheet. The accepted seconds sum to 6,790. At a threshold of 901 seconds the qualifying counts all become zero. The three weekly rows, accepted durations and registration totals must remain unchanged.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-weekly-query` and add `study.py`, `clean.py`, `warehouse.py` from `course/examples/_shared`. Use SQLite 3.37 or newer via Python's sqlite3 module. The examples were checked with SQLite 3.45.3. The database lives only in memory. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
('2026-05-04', 4, 6, 4, 3, 2400)
('2026-05-11', 5, 5, 5, 4, 2281)
('2026-05-18', 6, 5, 3, 2, 2109)
invalid cutoff
```

## Reading the result

Removing all week-two events leaves its registration count at five. The resulting zero means no accepted events in the loaded table. An independent ingestion control must still distinguish an empty week from a failed load. A declining active count in this synthetic extract supports investigating telemetry and behavior. It cannot identify a cause.

When reusing the statement on a larger table, examine the interval join plan and test an index on started. Keep cutoff, extract revision, zone and run time with the export so a later result can be reproduced.

## Interview questions

### Why count eid after a left join?

A retained week with no match still produces a joined row. COUNT(*) would report one. A non-null event key counts only genuine matches.

### Why compare against the workbook and Python?

Separate implementations can reveal reference and query mistakes. They share the same fixture and cleaning assumptions, so a source error still requires independent reconciliation.

### What changes for a partial final week?

Clamp the upper interval and eligibility boundary to the actual cutoff and expose a completeness flag. Avoid comparing partial opportunity with a full week without adjustment.

## Revision

Start from covered weeks. Aggregate activity separately from eligibility. Test an empty week, strict threshold and invalid parameters. Reconcile before publishing.
