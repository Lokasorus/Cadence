{"id": "analysis-source-checks", "p": "analysis", "g": "Data analysis", "module": "Analytics portfolio", "title": "Design source to dashboard reconciliation", "level": "Intermediate", "tags": ["Locate the first stage where a dashboard diverges", "Analytics portfolio"], "prerequisites": "Row-level audit controls and weekly summaries", "related": ["analysis-pipeline", "analysis-dashboard", "analysis-reconcile"], "sources": {"The Government Data Quality Framework - GOV.UK": "https://www.gov.uk/government/publications/the-government-data-quality-framework/the-government-data-quality-framework", "The AQuA Book - GOV.UK": "https://www.gov.uk/government/publications/the-aqua-book-guidance-on-producing-quality-analysis-for-government", "csv — CSV File Reading and Writing — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/csv.html"}, "date": "2027-01-01", "project": true}

## Locate the first stage where a dashboard diverges

A manager verifies the dashboard's total of 6,790 seconds against the source and signs off. The next morning a reviewer notices that the week-two chart is wrong. The report builder swapped durations between two events in different weeks. A grand total cannot tell whether a measurement belongs to the right week or learner.

Design a reconciliation ladder. Each handoff between stages has an input grain, an expected transformation and a test that can disagree with the next stage. A control derived twice by the same function can reproduce the same bug. Use an independently reviewed snapshot, a second calculation or an event trace to challenge the first implementation.

## Define contracts at three boundaries

At extraction require the expected source population, preserved logical keys and a documented exception ledger. At the BI import boundary verify that the event export contains exactly one row per accepted identifier. Compare learner, UTC day and seconds for each key. At the presentation boundary compare the week, visible event count, time and distinct qualifying learners, including the effect of the current filters.

The diagram shows why a reviewer should stop at the first disagreement. If the file is already wrong, changing a chart formula cannot recover the original values. If the file is right and the view is wrong, inspect filter and aggregation choices before rebuilding the extract.

```dot
"Raw evidence" -> "16 accepted" [label="5 classified"]
"16 accepted" -> "Activity.csv" [label="key and payload"]
"Activity.csv" -> "Three weeks" [label="aggregate"]
"Three weeks" -> "Dashboard" [label="selected scope"]
```

## Worked example

E01 belongs to L1 on May 4 and carries 600 seconds. E09 belongs to L5 on May 12 and carries 300 seconds. Swap only those two durations. Both still qualify, both learner sets remain unchanged and the whole-period sum still equals 6,790. Weekly seconds change from 2,400 and 2,281 to 2,100 and 2,581.

A separate failure changes only the displayed second-week active count from four to five. That suggests event counting because five qualifying events belong to four people. The row-level comparison passes while the visual-level comparison fails.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-source-checks` and add `study.py`, `clean.py`, `bi.py` from `course/examples/_shared`. No packages are needed. Run this in a fresh lab folder. It writes Activity.csv, Learner.csv and Dates.csv. The Python tests verify the data and expected results independently of the BI software. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
pass
['E01', 'E09'] [(6, 2100, 3), (5, 2581, 4), (5, 2109, 2)]
visual mismatch
```

## Reading the result

The static expected values stand in for a separately reviewed dashboard export. In a live review export the actual visual with its filter state, data version and timestamp. If a report rounds minutes for display, compare raw seconds first and define rounding tolerance only at the presentation layer.

For this small fixture it is inexpensive to compare every event. For larger feeds partition the investigation by date and key range, then compare the records in suspect partitions. Keep access to identifiers limited to the people resolving discrepancies.

## Interview questions

### Why include a key uniqueness check before a dictionary comparison?

A dictionary can overwrite duplicate keys. Identical duplicate records could then vanish from the audit even when the report double counts them.

### What can two independent calculations still miss?

They can share a defective source or a misunderstood definition. Compare with producer controls and have the decision owner confirm the metric contract.

### How would you investigate a mismatch visible only under a device filter?

Capture the selected device, compare membership of the learner dimension and inspect its relationship to events. Then repeat the weekly calculation on those event IDs.

## Revision

Check key multiplicity, payloads and aggregates separately. Inject a corruption that balances globally. Record the filter state and stop at the first failing boundary.
