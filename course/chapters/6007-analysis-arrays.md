{"id": "analysis-arrays", "p": "analysis", "g": "Data analysis", "module": "Excel and Google Sheets", "title": "Dynamic arrays and filtering", "level": "Intermediate", "tags": ["Return the people behind a weekly count", "Excel and Google Sheets"], "prerequisites": "Boolean comparisons and the Activity sheet", "related": ["analysis-criteria", "analysis-lookup"], "sources": {"FILTER function | Microsoft Support": "https://support.microsoft.com/en-us/office/filter-function-f4f7cb66-82eb-4767-8f7c-4877ad80c759", "UNIQUE function | Microsoft Support": "https://support.microsoft.com/en-us/office/unique-function-c5ab87fd-30a3-4ce9-9d1a-40204fb85e1e", "FILTER function - Google Docs Editors Help": "https://support.google.com/docs/answer/3093197?hl=en", "UNIQUE function - Google Docs Editors Help": "https://support.google.com/docs/answer/10522653?hl=en", "IFNA function - Google Docs Editors Help": "https://support.google.com/docs/answer/9365944?hl=en"}, "date": "2027-01-01", "project": true}

## Return the people behind a weekly count

A weekly report shows five qualifying study events in week two. The team wants a list of learners for a follow-up analysis. Copying visible rows into a separate tab leaves duplicate names and a list that becomes stale when the threshold changes. A dynamic array formula returns multiple cells from one expression and recalculates their extent when the input changes.

First select rows by week and duration. Project the learner column from those rows. Remove repeated identifiers and sort the result. The order matters. If you remove duplicate learners before checking eligibility, a short first session can hide a later qualifying event. If you remove duplicates across the entire event table, different event IDs prevent the rows from collapsing.

## Reserve space for the result

Run the included Python lab first. Import `activity.csv` into a new sheet named Activity, starting at A1. Use comma separation, keep A through D as text and parse E and F as whole numbers. The header is `eid,sid,uid,started,week,seconds`. There are sixteen data rows ending at row 17. Use English function names and comma argument separators in Excel for Microsoft 365 or Google Sheets. The Python code calculates the controls independently.

Put week number 2 in H2 and minimum 300 in I2. Leave K2:K17 clear and place a label in K1. In Excel put this formula in K2, outside any Excel table.

`=SORT(UNIQUE(FILTER(C2:C17,(E2:E17=H2)*(F2:F17>=I2),"")))`

In Sheets enter `=IFNA(SORT(UNIQUE(FILTER(C2:C17,E2:E17=H2,F2:F17>=I2)),1,TRUE),"")`. Each condition has sixteen positions. Multiplication combines the two Boolean arrays in Excel. Sheets accepts the two conditions as separate arguments. The empty-string fallback handles a week with no matches. Use it only after checking the inputs for errors because IFNA can also catch an upstream missing-value error.

The diagram follows the learner column through both operations. The first stage keeps event multiplicity so a reviewer can reconcile it with COUNTIFS.

```dot
"16 IDs" -> "Week 2 events" [label="week mask"]
"Week 2 events" -> "L1 L3 L5 L5 L2" [label="300 or more"]
"L1 L3 L5 L5 L2" -> "L1 L2 L3 L5" [label="unique and sort"]
```

## Worked example

E07 contributes L1, E08 contributes L3, E09 and E11 both contribute L5 and E12 contributes L2. K2:K5 should contain L1, L2, L3 and L5. Use `=SUMPRODUCT(--(LEN(K2:K17)>0))` in M2 to count nonempty identifiers in this dedicated area. The count is four. Set I2 to 601. L5 alone remains because E11 lasts 720 seconds. At 901 no learner survives and M2 should show zero.

Return to 300. If the results cannot expand, look below K2. A single old label at K4 blocks a four-row result. Move that label out of the reserved range and recalculate. Do not delete the original activity rows.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-arrays` and add `study.py`, `clean.py`, `activity.py` from `course/examples/_shared`. No packages are required. This writes seven CSV files into the fresh lab directory, replacing files with those names. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
300 ['L1', 'L3', 'L5', 'L5', 'L2'] ['L1', 'L2', 'L3', 'L5'] 4
601 ['L5'] ['L5'] 1
901 [] [] 0
```

## Reading the result

The first-occurrence shortcut loses L5 at the higher threshold. Filtering before deduplication protects the meaning of at least one qualifying event. A blank fallback can still occupy one formula cell. Counting its rows or using COUNTA can give a misleading one on an empty result. The length check ignores the empty string.

Reserve room for the largest possible list and keep unrelated labels outside it. If the source grows beyond sixteen rows, extend both the source arrays and the check range together.

## Interview questions

### Why sort after removing repeats?

It reduces the number of values being sorted and produces a stable review order. If first appearance matters, retain the natural event order instead.

### How do you distinguish no matches from blocked expansion?

Check the filter criteria and the formula's error indicator. A clear result area with a valid no-match case should produce an empty display and a zero count.

### How would you add device as a second criterion?

Join a validated registration field at event grain and extend the mask with the device condition. Deduplicate learner IDs after that filter and explain that the segment describes signup device.

## Revision

Filter first, project the right key and deduplicate. Test an empty result, a returning learner and an obstructed output area.
