{"id": "analysis-criteria", "p": "analysis", "g": "Data analysis", "module": "Excel and Google Sheets", "title": "SUMIFS and COUNTIFS", "level": "Beginner", "tags": ["Reconcile event counts with qualifying minutes", "Excel and Google Sheets"], "prerequisites": "Conditional tests and locked ranges", "related": ["analysis-conditional", "analysis-anchors", "analysis-denominators"], "sources": {"SUMIFS function | Microsoft Support": "https://support.microsoft.com/en-us/office/sumifs-function-c9e748f5-7ea7-455d-9406-611cebce642b", "COUNTIFS function | Microsoft Support": "https://support.microsoft.com/en-us/office/countifs-function-dda3dc6e-f74e-4aee-88bc-aa8c2a866842", "SUMIFS function - Google Docs Editors Help": "https://support.google.com/docs/answer/3238496?hl=en", "COUNTIFS - Google Docs Editors Help": "https://support.google.com/docs/answer/3256550?hl=en"}, "date": "2027-01-01", "project": true}

## Reconcile event counts with qualifying minutes

The study team wants two numbers per week. How many focused events reached five minutes and how much time did those events account for? Adding every duration and dividing by 300 seems tempting. A single 900-second session would become three events even though only one occurred. We need separate aggregations over the same rows.

COUNTIFS counts rows satisfying every criterion. SUMIFS takes a measure range first and adds only values at the positions that pass every test. Construct the predicates once in words. The row belongs to the requested week and its validated duration meets the minimum. The measure is seconds. Convert to minutes after summing so individual rounding errors cannot accumulate.

## Align the ranges

Run the included Python lab first. Import `activity.csv` into a new sheet named Activity, starting at A1. Use comma separation, keep A through D as text and parse E and F as whole numbers. The header is `eid,sid,uid,started,week,seconds`. There are sixteen data rows ending at row 17. Use English function names and comma argument separators in Excel for Microsoft 365 or Google Sheets. The Python code calculates the controls independently.

Set H1:K1 to Week, Events, Seconds and Minutes. Put 1, 2 and 3 down H2:H4. Enter 300 in M2 and label M1 Minimum seconds. Put the following formulas in row two and fill I2:K2 down through row four.

- I2 uses `=COUNTIFS($E$2:$E$17,H2,$F$2:$F$17,">="&$M$2)`.
- J2 uses `=SUMIFS($F$2:$F$17,$E$2:$E$17,H2,$F$2:$F$17,">="&$M$2)`.
- K2 uses `=J2/60`. Display two decimal places while retaining the calculated value.

The diagram treats the criteria as a shared row selection. The count and the sum have different units and different consumers.

```dot
"16 observations" -> "Week 1" [label="6 rows"]
"Week 1" -> "At least 300" [label="4 rows"]
"At least 300" -> "4 events" [label="count"]
"At least 300" -> "2220 seconds" [label="sum"]
"2220 seconds" -> "37 minutes" [label="divide by 60"]
```

## Worked example

Week one contains 600, 300, 420, 120, 900 and 60 seconds. The fourth and sixth observations fall below the threshold. Add the other four for 2,220 seconds, or 37 minutes. In week two all five events qualify, giving 2,281 seconds. Week three contributes 500, 420 and 650 for 1,570 seconds.

Sum I2:I4 to get twelve events. Sum J2:J4 to get 6,071 seconds. The difference from the full total is 719 seconds, made up of 120, 60, 240 and 299. These are real short observations, so retain them for other analyses.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-criteria` and add `study.py`, `clean.py`, `activity.py` from `course/examples/_shared`. No packages are required. This writes seven CSV files into the fresh lab directory, replacing files with those names. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
4 2220 37.00 3
5 2281 38.02 4
3 1570 26.17 2
strict cutoff (3, 1920, 3)
```

## Reading the result

Raise the minimum to 301. E02 drops out of week one and E09 drops out of week two. The affected learners have other qualifying events, so the number of active learners can stay unchanged. Restore M2 to 300 after testing.

A mismatched range length can produce an error. A one-row offset of equal length is more dangerous because the arithmetic can still succeed against the wrong weeks. Inspect start and end addresses together. A week with no observations returns zeros for both formulas. Use an independent coverage log before treating those zeros as observed inactivity.

## Interview questions

### Why join the comparison sign to a cell with an ampersand?

It builds a criterion such as greater than or equal to 300. Quoting the address itself leaves a literal string. If the threshold changes, inspect the constructed criterion.

### Can two COUNTIFS expressions implement an either-or condition?

Add counts only for disjoint choices. For overlapping predicates subtract their intersection or classify each row once using a helper column.

### Could six thousand seconds establish broad engagement?

A few people may contribute many long events. Pair duration with unique learner counts and a distribution of minutes per learner before deciding whom to target.

## Revision

Share the row conditions. Keep ranges aligned. Separate events from people and seconds from minutes. Explain all excluded time.
