{"id": "analysis-pivot", "p": "analysis", "g": "Data analysis", "module": "Excel and Google Sheets", "title": "Pivot tables and calculated fields", "level": "Intermediate", "tags": ["Build a weekly pivot that survives an uneven group size", "Excel and Google Sheets"], "prerequisites": "Group totals and the Activity source", "related": ["analysis-criteria", "analysis-arrays"], "sources": {"Create a PivotTable to analyze worksheet data | Microsoft Support": "https://support.microsoft.com/en-us/office/create-a-pivottable-to-analyze-worksheet-data-a9a84538-bfe9-40a9-a8e9-f99134456576", "Create & use pivot tables - Computer - Google Docs Editors Help": "https://support.google.com/docs/answer/1272900?hl=en", "Refresh PivotTable data | Microsoft Support": "https://support.microsoft.com/en-us/office/refresh-pivottable-data-6d24cece-a038-468a-8176-8b6568ca9be2", "Google Sheets function list - Google Docs Editors Help": "https://support.google.com/docs/table/25273?hl=en"}, "date": "2027-01-01", "project": true}

## Build a weekly pivot that survives an uneven group size

A manager asks which week had the longest typical study event. Someone averages the three weekly means and presents it as the overall mean. Weeks have different numbers of observations, so this gives a five-event week the same influence as a six-event week. A pivot table can show both the weekly detail and the correct underlying totals if its source and aggregation are explicit.

A pivot groups source records by the fields placed on rows or columns. Value fields specify aggregations inside those groups. A calculated source column is evaluated for each input row before grouping. A pivot calculated field can operate on aggregated fields and has product-specific restrictions. Use a simple additive calculation for the first comparison and keep the source columns available for verification.

## Build the view in both tools

Run the included Python lab first. Import `activity.csv` into a new sheet named Activity, starting at A1. Use comma separation, keep A through D as text and parse E and F as whole numbers. The header is `eid,sid,uid,started,week,seconds`. There are sixteen data rows ending at row 17. Use English function names and comma argument separators in Excel for Microsoft 365 or Google Sheets. The Python code calculates the controls independently.

Select Activity A1:F17. In Excel choose Insert, PivotTable, From Table/Range and place the result on a new worksheet. In Sheets use Insert, Pivot table and a new sheet. Set week as the row field. Add eid summarized by Count in Excel or COUNTA in Sheets. Add seconds summarized by SUM. Add seconds again summarized by AVERAGE where the editor permits it. Otherwise divide each displayed seconds sum by its event count beside the pivot.

For a conventional Excel pivot built from the range, open PivotTable Analyze, Fields, Items & Sets, Calculated Field. Name the field Minutes and enter `=seconds/60`. In Sheets add a calculated field under Values and use `=SUM(seconds)/60` with custom summarization. If the editor restricts calculated fields, add G1 minutes and `=F2/60` down G2:G17, expand the source and use SUM of minutes. Keep the source time unit visible.

The diagram shows why totals and denominators must travel together. The grand average can be rebuilt without averaging any of the displayed rates.

```dot
"Week 1" -> "6790 seconds" [label="2400"]
"Week 2" -> "6790 seconds" [label="2281"]
"Week 3" -> "6790 seconds" [label="2109"]
"6790 seconds" -> "424.375 per event" [label="divide by 16"]
```

## Worked example

The three rows should read 6 events and 2,400 seconds, 5 and 2,281, then 5 and 2,109. Divide each total by its count for 400, 456.2 and 421.8 seconds. Week two has the highest mean. Averaging those three numbers gives 426. The correct grand mean weights each week by its number of events.

```math
\bar x=\frac{6(400)+5(456.2)+5(421.8)}{6+5+5}=424.375
```

Grand minutes display as 113.17 to two decimal places. Keep full precision before rounding. There are still only sixteen observations even if a pivot shows several measures per row.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-pivot` and add `study.py`, `clean.py`, `activity.py` from `course/examples/_shared`. No packages are required. This writes seven CSV files into the fresh lab directory, replacing files with those names. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
1 6 2400 400 40.00
2 5 2281 456.2 38.02
3 5 2109 421.8 35.15
overall 424.375 equal weeks 426.0
```

## Reading the result

Append a test record with a new event identifier and 60 seconds in week three. Expand the source, refresh and expect 2,169 seconds for that week. A fixed range ending at row 17 leaves the old value even after refresh. Undo the test and refresh again.

A pivot event count does not deduplicate learners. Averages here include short sessions. If the question changes to typical learner effort, aggregate by learner first and choose how to treat people with no observations.

## Interview questions

### Why can a pivot show Count of seconds unexpectedly?

An imported measure may include text. Check numeric counts and investigate mixed types before selecting SUM.

### Is dividing by sixty safe at either stage?

Addition distributes over division by a constant. Rounding each converted value destroys that identity. Keep raw seconds for reconciliation.

### When is 426 the right summary?

If the measurement plan gives each week identical weight regardless of its volume. For the average recorded event, use total seconds divided by total observations and label the distinction.

## Revision

Choose fields and aggregations deliberately. Preserve denominators. Rebuild the grand total and prove that refresh includes an appended record.
