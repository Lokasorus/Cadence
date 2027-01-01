{"id": "analysis-spine", "p": "analysis", "g": "Data analysis", "module": "SQL for analysts", "title": "Date spines and zero activity days", "level": "Intermediate", "tags": ["Restore the eight dates missing from the activity table", "SQL for analysts"], "prerequisites": "Recursive CTEs and left joins", "related": ["analysis-rolling", "analysis-anti"], "sources": {"The WITH Clause": "https://www.sqlite.org/lang_with.html", "Date And Time Functions": "https://www.sqlite.org/lang_datefunc.html", "SELECT": "https://www.sqlite.org/lang_select.html", "Window Functions": "https://www.sqlite.org/windowfunctions.html"}, "date": "2027-01-01", "project": true}

## Restore the eight dates missing from the activity table

The raw daily report has thirteen dates for a twenty-one-day window. A line drawn directly through those thirteen points skips days with no accepted activity. Dividing total seconds by thirteen answers a question about recorded days. A team planning daily capacity instead needs a complete calendar and a policy for gaps.

A date spine is a table with one row for every date in the reporting interval. Start from that table and attach measurements by date with a left join. Preserve the distinction between a day with zero accepted rows and a day whose source cannot be trusted. The fixture establishes the number of accepted records in this file. It cannot establish that every real client delivered its data.

## Generate the interval safely

A recursive CTE starts with an anchor row, then derives subsequent rows from the previous result. The anchor emits the first date only when it precedes the exclusive stop. The recursive part adds one day and checks the same stop condition. With strictly increasing ISO dates and a finite endpoint the recursion terminates.

Group events by date before the join to keep the calendar unique. COALESCE turns an absent daily aggregate into zero accepted seconds for this exercise. Keep a count column to distinguish a day with a measured zero from a day with no events. The diagram adds May 7 back before computing the rolling mean.

```dot
"21 calendar days" -> "Join by UTC date" [label="preserve all"]
"13 observed days" -> "Join by UTC date" [label="attach totals"]
"Join by UTC date" -> "May 7 zero rows" [label="missing group"]
"May 7 zero rows" -> "May 8 mean 340" [label="calendar frame"]
```

## Worked example

Within the May 6 through May 8 frame the daily totals are 120, zero and 900. Adding them yields 1,020 seconds. Divide by three calendar days to obtain 340 seconds. Using three observed dates instead would pull in May 5 and raise the result to 480.

For the entire period the same 6,790 seconds divided by thirteen observed days yields about 522.31 seconds. Dividing by twenty-one calendar days yields about 323.33 seconds. The denominator explains the difference. Both calculations use accepted seconds from the file and omit any unknown timer values.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-spine` and add `study.py`, `clean.py`, `warehouse.py` from `course/examples/_shared`. Use SQLite 3.37 or newer via Python's sqlite3 module. The examples were checked with SQLite 3.45.3. The database lives only in memory. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
[('2026-05-06', 1, 120, 480.0), ('2026-05-07', 0, 0, 180.0), ('2026-05-08', 1, 900, 340.0)]
empty dates ['2026-05-07', '2026-05-09', '2026-05-13', '2026-05-14', '2026-05-16', '2026-05-19', '2026-05-21', '2026-05-23']
```

## Reading the result

The empty-window test protects against a common extra anchor row. A reversed window also returns no rows. A production interface should reject invalid parameters explicitly so a typo cannot look like an empty business period.

For recurring reports a persisted calendar can supply holidays, fiscal periods and expected ingestion status. Join a coverage log before converting missing values to zeros. If a load failed, keep that day's amount unknown and withhold rolling averages until their full required frame is trustworthy.

## Interview questions

### Why aggregate before joining the calendar?

A date with several observations would otherwise appear several times. Window frames would count events instead of days. Verify that the final date key is unique.

### Can you place a filter on daily.n in the final WHERE clause?

A positive-count filter removes the restored dates. Apply eligibility tests to source events before grouping if the calendar must remain complete.

### How would you handle a learner who registers midway through May?

Begin their eligible date spine at registration. Filling earlier days with zeros creates artificial inactivity and can bias onboarding comparisons.

## Revision

Generate only eligible dates. Preserve them with a left join. Separate absent rows, measured zeros and failed loads. State the denominator.
