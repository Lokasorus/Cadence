{"id": "analysis-anchors", "p": "analysis", "g": "Data analysis", "module": "Excel and Google Sheets", "title": "Relative absolute and mixed references", "level": "Beginner", "tags": ["Copy a weekly calculation across a threshold grid", "Excel and Google Sheets"], "prerequisites": "Fill handles and the six-column activity file", "related": ["analysis-imports", "analysis-denominators"], "sources": {"Switch between relative, absolute, and mixed references | Microsoft Support": "https://support.microsoft.com/en-us/office/switch-between-relative-absolute-and-mixed-references-dfec08cd-ae65-4f56-839e-5f0d8d0baca9", "COUNTIFS function | Microsoft Support": "https://support.microsoft.com/en-us/office/countifs-function-dda3dc6e-f74e-4aee-88bc-aa8c2a866842", "COUNTIFS - Google Docs Editors Help": "https://support.google.com/docs/answer/3256550?hl=en"}, "date": "2027-01-01", "project": true}

## Copy a weekly calculation across a threshold grid

An analyst tests how many study events survive different minimum durations. The first cell is correct. After copying it right, the next column compares the session identifier to the week number. The spreadsheet moved every relative reference, including the input range. The calculation needs different movement rules for the source, the week and the threshold.

A relative reference stores a displacement from the formula cell. An absolute reference fixes both coordinates during copying. A mixed reference fixes just the row or column. Read a dollar sign as a lock on the coordinate immediately following it. These rules describe copying a formula. Inserting rows, moving cells or sorting only part of a table can change the result in other ways.

## Draw the grid before filling

Run the included Python lab first. Import `activity.csv` into a new sheet named Activity, starting at A1. Use comma separation, keep A through D as text and parse E and F as whole numbers. The header is `eid,sid,uid,started,week,seconds`. There are sixteen data rows ending at row 17. Use English function names and comma argument separators in Excel for Microsoft 365 or Google Sheets. The Python code calculates the controls independently.

Put Week in H1, weeks 1, 2, 3 down H2:H4 and thresholds 300, 420, 600 across I1:K1. I2 should test the week in H2 and the minimum in I1. When filled right, H must stay fixed while I becomes J. When filled down, row 1 must stay fixed while row 2 becomes 3.

The diagram traces the first formula into the diagonally adjacent cell. Both source ranges remain fixed. Relative movement is intentional only for one coordinate of each header.

```dot
"I2 week 1 at 300" -> "J2 week 1 at 420" [label="right"]
"I2 week 1 at 300" -> "I3 week 2 at 300" [label="down"]
"J2 week 1 at 420" -> "J3 week 2 at 420" [label="down"]
"I3 week 2 at 300" -> "J3 week 2 at 420" [label="right"]
```

## Worked example

In I2 enter `=COUNTIFS($E$2:$E$17,$H2,$F$2:$F$17,">="&I$1)`. Fill across through K2 and down through K4. Inspect J3. It should read `=COUNTIFS($E$2:$E$17,$H3,$F$2:$F$17,">="&J$1)`. In week two the seconds are 360, 600, 300, 720 and 301. Only 600 and 720 reach 420, giving two.

Test a failure by fixing both coordinates of `$H$2`. The first row still works. Every subsequent row also reports week one. Now use the ordinary relative reference `=I2-J2` in M2 and copy it to M3. The loss when the threshold increases to 420 changes from one event to three.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-anchors` and add `study.py`, `clean.py`, `activity.py` from `course/examples/_shared`. No packages are required. This writes seven CSV files into the fresh lab directory, replacing files with those names. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
1 [4, 3, 2] loss 1
2 [5, 2, 2] loss 3
3 [3, 3, 1] loss 0
fixed header error [4, 3, 2] expected [5, 2, 2]
```

## Reading the result

Every row is nonincreasing from left to right. Raising a threshold cannot admit a new record. The fixed-header error passes that test, so also check known coordinates from different weeks. In K4 the sole qualifying event is E17 at 650 seconds.

This grid counts events. L1 contributes twice to I2. To measure unique learners, first produce one row per learner and week with the maximum duration or filter and deduplicate learner IDs for each cell.

## Interview questions

### Which reference belongs to a single global threshold?

Use an absolute address such as `$I$1`. If each column has its own minimum, release the column lock while keeping the header row fixed.

### Why inspect the diagonally adjacent formula?

A horizontal copy tests column movement and a vertical copy tests row movement. The diagonal reveals both errors at once. Also inspect the far boundary of the filled block.

### How would you extend the grid for new activity rows?

Expand both source ranges together or use structured references with an expanding table. Test the first appended row and a row just below the threshold before relying on refresh.

## Revision

Lock each coordinate according to how it should move. Trace a diagonal copy. Check known cells and the monotonic threshold rule.
