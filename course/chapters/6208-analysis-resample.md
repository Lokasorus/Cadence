{"id": "analysis-resample", "p": "analysis", "g": "Data analysis", "module": "Python for analysts", "title": "Time series and resampling", "level": "Intermediate", "tags": ["Anchor pandas weeks to the same Monday as SQL", "Python for analysts"], "prerequisites": "Datetime columns, grouped counts and UTC weeks", "related": ["analysis-reshape", "analysis-windows", "analysis-spine"], "sources": {"pandas.DataFrame.resample — pandas 3.1.2 documentation": "https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.resample.html", "Time series / date functionality — pandas 3.1.2 documentation": "https://pandas.pydata.org/docs/user_guide/timeseries.html", "pandas.to_datetime — pandas 3.1.2 documentation": "https://pandas.pydata.org/docs/reference/api/pandas.to_datetime.html", "pandas.date_range — pandas 3.1.2 documentation": "https://pandas.pydata.org/docs/reference/api/pandas.date_range.html"}, "date": "2027-01-01", "project": true}

## Anchor pandas weeks to the same Monday as SQL

The SQL report begins each week on Monday. A new pandas report uses a weekly frequency and labels a point with Sunday. Some counts look familiar, but a May 11 activity appears beside the wrong date in a joined table. A weekly label alone does not reveal which endpoint is included or which part of the interval the label names.

Resampling groups time-indexed observations into intervals. The frequency specifies the spacing and anchor. The closed argument selects the endpoint included in each group. The label argument chooses the timestamp used to represent the group in the output. Specify all three so another analyst can reconstruct the same calendar.

## Convert instants before bucketing

Parse the fixture's ISO text with UTC enabled. A timezone-aware timestamp identifies an instant and can be converted to another calendar without changing that instant. Use the W-MON frequency, left-closed windows and left labels to obtain intervals from one Monday midnight through the instant before the next Monday. Each row is attributed by the session opening.

The diagram follows a session at precisely May 11 midnight and one just before it. Switching the label alone changes the displayed index. Switching closure can change which events belong to the intervals.

```dot
"May 10 23:59 UTC" -> "May 4 bucket" [label="before boundary"]
"May 11 00:00 UTC" -> "May 11 bucket" [label="left included"]
"May 11 09:00 UTC" -> "May 11 bucket" [label="E07"]
"May 11 bucket" -> "4 active" [label="distinct IDs"]
```

## Worked example

In UTC the first six accepted rows sum to 2,400 seconds. Four observations reach five minutes and the unique learners are L1, L2 and L4. In the second week E12 occurs at May 17 20:00 UTC and contributes L2. The resulting totals are 3, 4 and 2.

Convert to Asia/Kolkata first. E12 now falls on May 18. The observed local-week counts become 3, 3 and 3. That is a change of calendar membership. It cannot be fixed by renaming the UTC output labels.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-resample` and add `study.py`, `clean.py` from `course/examples/_shared`. Use a fresh Python 3.12 environment. Install `python -m pip install pandas==3.1.2 numpy==2.5.4 tzdata==2026.6`. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
[('2026-05-04', 3), ('2026-05-11', 4), ('2026-05-18', 2)]
Kolkata [3, 3, 3]
left [1, 2]
right [3]
```

## Reading the result

The explicit calendar keeps the same three output rows even when the qualifying subset has no observation at an edge. Reindexing can add absent dates. It cannot restore activities lost before extraction. The first local week lacks five and a half hours of possible coverage because the source begins at UTC midnight.

The right-closed probe groups the boundary with its preceding Sunday. For a report defined by Monday starts this is a useful failure test. Compare both the labels and the set of contributing event IDs when validating any alternate frequency.

## Interview questions

### Why is a UTC-aware index valuable?

It distinguishes an actual instant from a naive clock reading. If input timestamps lack offsets, establish the source zone before conversion.

### When can a resampled zero mislead?

The calendar may include days before data collection or after a failed load. Use coverage metadata to separate unknown periods from verified zero activity.

### Can weekly active learners be computed by resampling daily unique counts with sum?

Repeats across days would be counted more than once. Resample the underlying identifiers and apply uniqueness within each weekly group.

## Revision

Specify zone, anchor, closure and label. Probe both sides of midnight. Reindex to a known calendar and keep coverage explicit.
