{"id": "analysis-date-text", "p": "analysis", "g": "Data analysis", "module": "Excel and Google Sheets", "title": "Text date and time transformations", "level": "Intermediate", "tags": ["Turn a UTC timestamp into a sortable week label", "Excel and Google Sheets"], "prerequisites": "ISO date parts and relative references", "related": ["analysis-windows", "analysis-imports", "analysis-anchors"], "sources": {"DATE function | Microsoft Support": "https://support.microsoft.com/en-us/office/date-function-e36c0c8c-4104-49da-ab83-82328b832349", "Google Sheets function list - Google Docs Editors Help": "https://support.google.com/docs/table/25273?hl=en", "Format numbers in a spreadsheet - Computer - Google Docs Editors Help": "https://support.google.com/docs/answer/56470?hl=en"}, "date": "2027-01-01", "project": true}

## Turn a UTC timestamp into a sortable week label

An export labels E12 with the text `2026-05-17T20:00:00Z`. The team wants to sort by hour, group by Monday and display a local time. A text timestamp is excellent evidence of the original instant. It does not automatically support date arithmetic in every spreadsheet locale. Parsing it as a regional date can yield blanks or silently swap month and day.

The fixture has exactly twenty characters per timestamp. The separators and final Z are fixed. The year starts at position one, month at six and day at nine. The time begins at position twelve. The Z denotes UTC. Treat this as a narrow input contract. A timestamp with fractional seconds or an explicit signed offset needs a different parser.

## Construct dates from components

Run the included Python lab first. Import `activity.csv` into a new sheet named Activity, starting at A1. Use comma separation, keep A through D as text and parse E and F as whole numbers. The header is `eid,sid,uid,started,week,seconds`. There are sixteen data rows ending at row 17. Use English function names and comma argument separators in Excel for Microsoft 365 or Google Sheets. The Python code calculates the controls independently.

Use G through J for UTC date, UTC time, Monday and Kolkata display. Type the following formulas in row two and copy through row 17. Format G and I as `yyyy-mm-dd`, H as `hh:mm:ss` and J as `yyyy-mm-dd hh:mm`.

- G2 uses `=DATE(VALUE(LEFT(D2,4)),VALUE(MID(D2,6,2)),VALUE(MID(D2,9,2)))`.
- H2 uses `=TIME(VALUE(MID(D2,12,2)),VALUE(MID(D2,15,2)),VALUE(MID(D2,18,2)))`.
- I2 uses `=G2-WEEKDAY(G2,2)+1`.
- J2 uses `=G2+H2+TIME(5,30,0)` for this fixed-offset example.

A spreadsheet time is a fraction of a day. Adding it to the date yields a date and time that can carry past midnight. The diagram follows two branches from the same raw timestamp. Keep I as the reporting calendar even if J shows a different date.

```dot
"E12 UTC text" -> "May 17" [label="DATE"]
"E12 UTC text" -> "20 hours" [label="TIME"]
"May 17" -> "May 11 Monday" [label="subtract 6"]
"May 17" -> "May 18 01:30" [label="add local time"]
"20 hours" -> "May 18 01:30" [label="plus 05:30"]
```

## Worked example

E12 is on row 12 because E10 was excluded. Sunday returns seven with WEEKDAY return type two. Subtract seven from May 17 and add one, producing Monday May 11. The UTC time is twenty divided by twenty-four days. Adding another five and a half hours moves the local display to the following day at 01:30.

For a round-trip check put `=TEXT(G2+H2,"yyyy-mm-dd")&"T"&TEXT(G2+H2,"hh:mm:ss")&"Z"=D2` in K2. Copy it down and require TRUE for every row. Try May 32 in a scratch copy. DATE can normalize that input into June. The reconstructed text exposes the change.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-date-text` and add `study.py`, `clean.py`, `activity.py` from `course/examples/_shared`. No packages are required. This writes seven CSV files into the fresh lab directory, replacing files with those names. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
E12 2026-05-11 2026-05-18T01:30:00+05:30
reject 2026-05-32T20:00:00Z
reject 2026-05-17T20:00:00+02:00
```

## Reading the result

The checker rejects invalid dates before grouping. It verifies all sixteen derived Mondays against the original week index. A fixed offset is sufficient for this limited Kolkata display. For regions that change offset, perform conversion with a named time zone upstream and import both the instant and its reporting date.

Store the Monday as a date. A display label such as Week 2 loses the year and can intermingle different reporting periods in a pivot table.

## Interview questions

### Why use DATE instead of joining fragments with slashes?

DATE accepts explicit year, month and day arguments. A slash-separated date can be interpreted differently on another computer. Still check for normalization.

### Would adding 330 to a spreadsheet date convert it to Kolkata time?

It adds 330 days. Use a time fraction or divide 330 minutes by 1,440. If offsets change, request zone-aware conversion.

### How would you debug a one-week mismatch?

Compare the raw instant, the calendar zone and the chosen first weekday. Then check whether the report uses opening or closing time. Test a local midnight boundary and a Sunday evening.

## Revision

Preserve UTC text. Construct numeric dates and time fractions. Round-trip the input. Separate display time from the reporting calendar.
