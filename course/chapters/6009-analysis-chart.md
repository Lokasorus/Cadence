{"id": "analysis-chart", "p": "analysis", "g": "Data analysis", "module": "Excel and Google Sheets", "title": "Chart choice and misleading scales", "level": "Beginner", "tags": ["Show a one-event change without exaggerating it", "Excel and Google Sheets"], "prerequisites": "Weekly counts, averages and axis units", "related": ["analysis-pivot", "analysis-denominators"], "sources": {"Data visualisation: charts – Government Analysis Function": "https://analysisfunction.civilservice.gov.uk/policy-store/data-visualisation-charts/", "Add & edit a chart or graph - Computer - Google Docs Editors Help": "https://support.google.com/docs/answer/63824?hl=en", "COUNTIFS - Google Docs Editors Help": "https://support.google.com/docs/answer/3256550?hl=en", "COUNTIFS function | Microsoft Support": "https://support.microsoft.com/en-us/office/countifs-function-dda3dc6e-f74e-4aee-88bc-aa8c2a866842"}, "date": "2027-01-01", "project": true}

## Show a one-event change without exaggerating it

A chart makes the first week look six times larger than the second. The underlying weekly event counts are six and five. The designer started the vertical axis at 4.8 to make small changes obvious. Readers naturally compare the lengths of columns from their baseline. A short axis can turn a modest difference into a dramatic visual claim.

Choose the chart from the question. A column chart compares magnitudes across a few ordered periods. A line chart emphasizes movement across successive observations. A table is often better for exact lookup. For this exercise show all accepted study events, including short ones, so a reader can compare logging volume with the separate weekly active learner metric.

## Construct the source and chart

Run the included Python lab first. Import `activity.csv` into a new sheet named Activity, starting at A1. Use comma separation, keep A through D as text and parse E and F as whole numbers. The header is `eid,sid,uid,started,week,seconds`. There are sixteen data rows ending at row 17. Use English function names and comma argument separators in Excel for Microsoft 365 or Google Sheets. The Python code calculates the controls independently.

Enter Week starting UTC and Accepted events in H1:I1. Put `=DATE(2026,5,4)` in H2, `=H2+7` in H3 and copy H3 to H4. Format the dates as day and short month. In I2 put `=COUNTIF($E$2:$E$17,1+(H2-$H$2)/7)` and fill through I4. Verify the three rows before inserting the chart.

Select H1:I4. In Excel use Insert, Column or Bar, Clustered Column. In Sheets choose Insert, Chart and Column chart, using H as the horizontal axis. Title it Accepted study events by week, May 2026 UTC. Set the vertical minimum to zero and maximum to seven for this snapshot. Use integer tick labels, one dark series, visible value labels and no redundant legend. Keep the data table beside it and add a text description that includes all three dates and counts.

The diagram compares two visual encodings of the same data. Each path divides the two visible heights. Only one preserves the original ratio.

```dot
"6 versus 5" -> "6 and 5 units" [label="base 0"]
"6 versus 5" -> "1.2 and 0.2" [label="base 4.8"]
"6 and 5 units" -> "1.2 times" [label="length ratio"]
"1.2 and 0.2" -> "6 times" [label="length ratio"]
```

## Worked example

The weeks starting May 4, 11 and 18 have six, five and five accepted events. The first decline is one event out of six, about 16.7 percent. There is no further change in volume. A zero-based chart with 20 pixels per event produces heights of 120, 100 and 100 pixels. With a baseline of 4.8, the first two visible lengths are proportional to 1.2 and 0.2 instead.

```math
\frac{6-4.8}{5-4.8}=6,\qquad \frac{6}{5}=1.2
```

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-chart` and add `study.py`, `clean.py`, `activity.py` from `course/examples/_shared`. No packages are required. This writes seven CSV files into the fresh lab directory, replacing files with those names. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
[6, 5, 5] 6/5 6
```

## Reading the result

Open `events.svg` in a browser for a local reference. It uses direct labels and the same zero baseline. Check that the May 11 and May 18 bars have identical height. In an expanding workbook revisit the upper bound at refresh so a new high cannot be clipped.

A stable event count can coexist with a declining number of unique people. Avoid labelling this chart engagement without defining the unit. When a week lacks coverage, mark it as unavailable instead of drawing a zero.

## Interview questions

### Why keep a table alongside the chart?

It supports exact lookup and people who cannot use the visual encoding. If the chart changes, keep the table and text description synchronized.

### Is every nonzero axis misleading?

A carefully labelled line chart can show small movements around a stable level. A column encodes length, so its baseline carries a stronger obligation to preserve magnitude.

### What would you show if a stakeholder asks about engagement?

Separate accepted events, qualifying events and distinct active learners. Use aligned dates and report definitions. A second series on an arbitrary second axis can create a spurious visual relationship.

## Revision

Match the chart to the question. Label the unit and calendar. Use zero-based lengths. Check equal values, missing coverage and clipping.
