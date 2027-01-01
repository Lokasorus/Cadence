{"id": "analysis-workbook", "p": "analysis", "g": "Data analysis", "module": "Excel and Google Sheets", "title": "Build a refreshable weekly KPI workbook", "level": "Advanced", "tags": ["Refresh a weekly KPI and prove that the new row counted", "Excel and Google Sheets"], "prerequisites": "Conditional aggregation, dynamic arrays and audit totals", "related": ["analysis-arrays", "analysis-chart", "analysis-reconcile"], "sources": {"FILTER function | Microsoft Support": "https://support.microsoft.com/en-us/office/filter-function-f4f7cb66-82eb-4767-8f7c-4877ad80c759", "UNIQUE function | Microsoft Support": "https://support.microsoft.com/en-us/office/unique-function-c5ab87fd-30a3-4ce9-9d1a-40204fb85e1e", "FILTER function - Google Docs Editors Help": "https://support.google.com/docs/answer/3093197?hl=en", "UNIQUE function - Google Docs Editors Help": "https://support.google.com/docs/answer/10522653?hl=en", "Refresh PivotTable data | Microsoft Support": "https://support.microsoft.com/en-us/office/refresh-pivottable-data-6d24cece-a038-468a-8176-8b6568ca9be2", "COUNTIFS function | Microsoft Support": "https://support.microsoft.com/en-us/office/countifs-function-dda3dc6e-f74e-4aee-88bc-aa8c2a866842"}, "date": "2027-01-01", "project": true}

## Refresh a weekly KPI and prove that the new row counted

The weekly workbook is due on Monday. Last week someone pasted the new extract below the old rows. The unique learner totals looked plausible because repeated identifiers collapsed. Event counts and time doubled. A refresh procedure needs to detect this failure even when the headline key performance indicator, or KPI, barely moves.

Build three linked sheets named Activity, Control and Weekly. Activity holds a replacement snapshot. Control records the expected number of accepted events and total seconds supplied by the audit, plus a minimum duration. Weekly reports observed people and event counts. Keep the raw events and exceptions from the lab alongside the workbook for investigation.

## Wire the checks before presenting the KPI

Run the included Python lab first. Import `activity.csv` into a new sheet named Activity, starting at A1. Use comma separation, keep A through D as text and parse E and F as whole numbers. The header is `eid,sid,uid,started,week,seconds`. There are sixteen data rows ending at row 17. Use English function names and comma argument separators in Excel for Microsoft 365 or Google Sheets. The Python code calculates the controls independently.

Make sure Activity has at least 2,001 rows. In Sheets use the Add rows control at the bottom if necessary. Reserve Activity rows 2 through 1001 for up to one thousand accepted events. Put Copies in G1. Fill `=IF(A2="","",COUNTIF($A$2:$A$1001,A2))` down G2:G1001. In Control A2:A4 write Minimum seconds, Expected events and Expected seconds. Enter 300, 16 and 6790 in B2:B4 from the reviewed contract. In B5 put the following release check.

`=IF(AND(ISNUMBER(B2),B2>=0,B2<=7200,B2=INT(B2),COUNTA(Activity!A2:A1001)=B3,COUNT(Activity!F2:F1001)=B3,SUM(Activity!F2:F1001)=B4,MAX(Activity!G2:G1001)=1,COUNTA(Activity!A1002:A2001)=0),"ready","hold")`

This is a bounded snapshot. Check file size before import, enforce the six-column schema and validate week values upstream. The overflow guard covers the next thousand positions only. The controls assume a nonempty extract. Keep a separate policy for an approved empty period.

## Calculate each week

In Weekly A1:C1 enter Week, Events at minimum and Active learners. Enter weeks 1, 2 and 3 in A2:A4. In B2 enter `=COUNTIFS(Activity!$E$2:$E$1001,A2,Activity!$F$2:$F$1001,">="&Control!$B$2)`. In C2 use the following formula in either current application. Copy both cells down through row four.

`=IF(B2=0,0,ROWS(UNIQUE(FILTER(Activity!$C$2:$C$1001,(Activity!$E$2:$E$1001=A2)*(Activity!$F$2:$F$1001>=Control!$B$2)))))`

Display `=Control!B5` beside the results. Release the chart of column C only when the status reads ready and the coverage and exception ledger have been reviewed. The diagram shows why matching headline counts alone cannot authorize a refresh.

```dot
"Replacement file" -> "Controls" [label="IDs and totals"]
"Controls" -> "Hold" [label="duplicate"]
"Controls" -> "Weekly" [label="ready"]
"Weekly" -> "Review" [label="events vs people"]
```

## Worked example

Week one has four qualifying events from L1, L1, L2 and L4. UNIQUE reduces them to three people. Check the three rows for event counts 4, 5, 3 and active counts 3, 4, 2.

Test a duplicate by copying Activity A2:F2 into A18:F18. Control must say hold even though week-one people stay at three. Clear the duplicate. Now append `E21,S19,L4,2026-05-23T12:00:00Z,3,300` as a hypothetical validated extension. Confirm hold until a new independent audit supplies 17 events and 7090 seconds. With those inputs the third active count becomes three.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-workbook` and add `study.py`, `clean.py`, `activity.py` from `course/examples/_shared`. No packages are required. This writes seven CSV files into the fresh lab directory, replacing files with those names. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
ready [(4, 3), (5, 4), (3, 2)]
hold [(5, 3), (5, 4), (3, 2)]
hold [(4, 3), (5, 4), (4, 3)]
ready [(4, 3), (5, 4), (4, 3)]
```

## Reading the result

For the next refresh preserve the prior workbook, clear A2:F1001 without touching G, replace the snapshot and update controls only from the signed-off extract. Recheck the first and last rows, review the three weekly sets and record the covered dates. Restore the baseline after the exercise. Never edit expected values merely to clear a warning.

The per-row duplicate scan grows expensive as data grows. Move key validation upstream to SQL for large feeds. Totals alone also miss ownership swaps, so retain the key-level comparison from the audit.

## Interview questions

### Why test a duplicate when the KPI is distinct?

Unique counts hide retries. Event counts and total duration reveal other consequences, while the copies column identifies the repeated key.

### Why branch on B2 before filtering?

A known zero prevents an empty array from being mistaken for one row. If the input is incomplete, the coverage review must still block a false inactivity claim.

### How would you extend the report into a fourth week?

Extend the audited source interval and weekly labels, copy both formulas, update the chart range and compare the first new boundary event against the previous period. Document any partial week.

## Revision

Replace snapshots. Protect checks and compare independent totals. Test duplicate, empty, appended and stale cases. Publish only after coverage review.
