{"id": "analysis-reshape", "p": "analysis", "g": "Data analysis", "module": "Python for analysts", "title": "Grouping and reshaping", "level": "Intermediate", "tags": ["Reshape activity into a week-by-device table", "Python for analysts"], "prerequisites": "Pandas group keys, pivots and unique counts", "related": ["analysis-merge", "analysis-pivot", "analysis-aggregate"], "sources": {"Group by: split-apply-combine — pandas 3.1.2 documentation": "https://pandas.pydata.org/docs/user_guide/groupby.html", "Reshaping and pivot tables — pandas 3.1.2 documentation": "https://pandas.pydata.org/docs/user_guide/reshaping.html", "pandas.DataFrame.reindex — pandas 3.1.2 documentation": "https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.reindex.html"}, "date": "2027-01-01", "project": true}

## Reshape activity into a week-by-device table

A manager wants to compare learners registered on mobile with those registered on desktop. The source contains one event per row, while the requested table has a single cell for every week and device. Calling pivot directly fails because several rows point to the same cell. The table shape is a presentation decision. Choosing what belongs in each cell is an analytical decision.

Grouping divides a table into collections of rows that share key values. Aggregation reduces each collection to one or more measurements. Reshaping moves a key from the row index to a column axis. A simple pivot requires unique coordinates because there is no default answer to which value should occupy a repeated position.

## Compute in long form first

Join the signup device once per learner and filter to observations of 300 seconds or more. Group by week and device. Keep the event count and distinct learner count in separate columns. The first reveals repeat study, while the second measures reach. The long result has one row for every observed combination. It is easy to inspect before spreading it across a matrix.

The diagram traces L5 in week two. Its two qualifying events belong to one desktop learner. L2 also contributes a desktop event in that week. Three desktop events therefore correspond to two people.

```dot
"L5 300" -> "Week 2 desktop" [label="first"]
"L5 720" -> "Week 2 desktop" [label="repeat"]
"L2 301" -> "Week 2 desktop" [label="another learner"]
"Week 2 desktop" -> "3 events" [label="size"]
"Week 2 desktop" -> "2 people" [label="nunique"]
```

## Worked example

In week one L1 and L4 are mobile registrations while L2 is desktop. The row reads two mobile and one desktop. In week two L1 and L3 are mobile. L2 and L5 are desktop. The counts are two and two. In week three only L1 and L6 qualify, both mobile. No desktop group is emitted, yet the known signup categories still include desktop.

Reindex the matrix with all three weeks and the two permitted device labels. Fill missing combinations with zero only after verifying that device assignments and source coverage are complete for the intended exercise. The row sums become 3, 4 and 2.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-reshape` and add `study.py`, `clean.py` from `course/examples/_shared`. Use a fresh Python 3.12 environment. Install `python -m pip install pandas==3.1.2 numpy==2.5.4`. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
duplicate coordinates
[(1, 'desktop', 1, 1), (1, 'mobile', 3, 2), (2, 'desktop', 3, 2), (2, 'mobile', 2, 2), (3, 'mobile', 3, 2)]
[[2, 1], [2, 2], [2, 0]]
```

## Reading the result

The five observed coordinates become six cells after completion. Melting the result back to long form retains that explicit zero. It cannot reconstruct the original event IDs because the aggregation discarded them. Preserve detail separately if a reviewer needs a drilldown.

Here a learner has one signup device, so groups are mutually exclusive within a week. For activity measured on several actual devices, one learner may appear in both columns. Recalculate the overall distinct count from the source instead of summing those segments.

## Interview questions

### Why did pivot fail?

The input had several values for the same week-device coordinate. Aggregate deliberately or use a pivot table with an explicit distinct-count function.

### Would counting rows after grouping learners work?

Only if one row represents one distinct learner in the intended cell. Grouping by week alone loses device detail. Keep every required dimension until the measure is defined.

### How should a new device category appear?

Validate the vocabulary before reindexing. An unexpected category could disappear silently when selecting only known columns. Update the contract or quarantine the new values first.

## Revision

Choose the cell grain. Aggregate while the table is long. Reindex known categories and check whether segment totals are additive.
