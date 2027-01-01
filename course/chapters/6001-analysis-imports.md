{"id": "analysis-imports", "p": "analysis", "g": "Data analysis", "module": "Excel and Google Sheets", "title": "Clean imports and explicit data types", "level": "Beginner", "tags": ["Stop a correct-looking import from changing the measure", "Excel and Google Sheets"], "prerequisites": "CSV headers and the study audit", "related": ["analysis-audit", "analysis-schema"], "sources": {"Import or export text (.txt or .csv) files | Microsoft Support": "https://support.microsoft.com/en-us/office/import-or-export-text-txt-or-csv-files-5250ac4c-663c-47ce-937b-339e391393ba", "Format numbers in a spreadsheet - Computer - Google Docs Editors Help": "https://support.google.com/docs/answer/56470?hl=en", "Google Sheets function list - Google Docs Editors Help": "https://support.google.com/docs/table/25273?hl=en", "csv — CSV File Reading and Writing — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/csv.html"}, "date": "2027-01-01", "project": true}

## Stop a correct-looking import from changing the measure

The activity export has sixteen records. A spreadsheet opens it with sixteen visible rows, yet the duration total falls short by five minutes. One value was pasted as text. A column that looks uniform can hold numbers, text and blanks. Formatting the cells to show two decimal places changes the display and may leave the underlying type untouched.

Start with a contract for each column. The event, session and learner identifiers are text, even if an upstream source later uses only digits. Preserve the UTC timestamp as text until a deliberate conversion step. The week number and duration are whole numbers. The accepted extract contains no missing values in those fields. The raw event feed has a different contract and includes an unknown timer.

## Import with a type boundary

Run the implementation first in a fresh directory. In Excel for Microsoft 365 choose Data, From Text/CSV and select `activity.csv`. Check the UTF-8 preview and comma delimiter. Choose Transform Data. Remove an automatic Changed Type step if it has already transformed identifiers. Set eid, sid, uid and started to Text and week and seconds to Whole Number. Close and load to a new worksheet starting at A1. Name it Activity.

In Google Sheets use File, Import, Upload and select the same file. Choose comma separation and disable automatic conversion of text to numbers, dates and formulas for this import. In H2 enter `=VALUE(E2)` and in I2 enter `=VALUE(F2)`. Fill down through row 17. Inspect the numbers, then paste the converted results as values into E2:F17 with automatic number formatting. Clear the temporary columns. Verify the controls before doing anything else.

The diagram tracks a text duration through a count test. A row count alone cannot detect this failure.

```dot
"16 records" -> "Count IDs" [label="16 present"]
"16 records" -> "Count numeric seconds" [label="15 after bad paste"]
"Count numeric seconds" -> "Repair F3" [label="convert text"]
"Repair F3" -> "6790 seconds" [label="sum again"]
```

## Worked example

A1:F1 should read `eid,sid,uid,started,week,seconds` across six cells. Row 3 is `E02,S02,L1,2026-05-04T11:00:00Z,1,300`. Put `=COUNTA(A2:A17)` in H2, `=COUNT(F2:F17)` in H3 and `=SUM(F2:F17)` in H4. Expect 16, 16 and 6790.

In a scratch copy type an apostrophe followed by 300 into F3. H2 stays at sixteen, H3 drops to fifteen and H4 drops to 6490. Confirm `=ISTEXT(F3)` is true. Restore F3 using the validated numeric value 300 and repeat all three checks. An identifier such as 0012 requires the opposite treatment because dropping its zeros loses information.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-imports` and add `study.py`, `clean.py`, `activity.py` from `course/examples/_shared`. No packages are required. This writes seven CSV files into the fresh lab directory, replacing files with those names. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
['E02', 'S02', 'L1', '2026-05-04T11:00:00Z', 1, 300] (16, 16, 6790)
text (16, 15, 6490)
```

## Reading the result

The checker treats every incoming token as text until validation. Splitting each line manually on a comma would fail for a quoted title containing punctuation. Use a CSV parser and record the source encoding. Reject ambiguous dates such as 05/06/26 unless the producer has specified an interpretation.

These checks prove that the expected numbers were imported on this snapshot. A duration swap can preserve the sum. Match event identifiers to individual values as a separate control before publishing.

## Interview questions

### Why preserve the timestamp as text?

It includes a UTC marker. Automatic localization can move a boundary event. If native date arithmetic is required, derive a typed column and retain the original for comparison.

### Can a correct row count establish a successful import?

It detects some truncations. Numeric counts, totals and key comparisons catch different errors. A missing event replaced by a duplicate can pass both row and amount checks.

### How should a recurring import handle a new seconds unit?

Stop the refresh, preserve the raw file and verify the schema version. Convert only confirmed batches under an explicit unit rule and replay known events.

## Revision

Protect identifiers and instants. Parse measures deliberately. Compare present rows, numeric rows and control sums before accepting a load.
