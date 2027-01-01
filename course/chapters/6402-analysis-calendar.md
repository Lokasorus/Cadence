{"id": "analysis-calendar", "p": "analysis", "g": "Data analysis", "module": "Business intelligence", "title": "Calendar tables and relationships", "level": "Intermediate", "tags": ["Keep dates with no recorded activity visible", "Business intelligence"], "prerequisites": "Date boundaries, left joins and dimensions", "related": ["analysis-star", "analysis-spine"], "sources": {"Design guidance for date tables in Power BI Desktop - Power BI | Microsoft Lea": "https://learn.microsoft.com/en-us/power-bi/guidance/model-date-tables", "CALENDAR function (DAX) - DAX | Microsoft Learn": "https://learn.microsoft.com/en-us/dax/calendar-function-dax", "Model relationships in Power BI Desktop - Power BI | Microsoft Learn": "https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-relationships-understand", "COUNTROWS function (DAX) - DAX | Microsoft Learn": "https://learn.microsoft.com/en-us/dax/countrows-function-dax"}, "date": "2027-01-01", "project": true}

## Keep dates with no recorded activity visible

A study report has thirteen bars covering three weeks. Someone built the date slicer directly from event dates and assumed each bar represented a calendar day. Eight dates with no accepted events never entered that list. A calendar dimension lets the report describe the analysis window independently of which observations arrived.

A useful daily calendar contains a unique nonblank date for each day in the required range, including weekends and gaps in the source. A relationship connects the day on the calendar to the event's reporting date. An opening at 09:00 will not match a midnight timestamp by equality. Convert instants to the intended reporting calendar and remove the time portion before joining.

## Build the daily axis

Run the lab first. In Power BI Desktop use Get data, Text/CSV to import Activity, Learner and Dates from the generated files. Use those exact table names. Set all day, monday and joined fields to Date, seconds to Whole number and the remaining fields to Text. Create active one-to-many relationships from Learner[uid] to Activity[uid] and Dates[day] to Activity[day], filtering toward Activity only. Remove unintended automatic relationships.

Inspect Dates in Table view. Its 21 rows cover the exercise from May 4 to May 24 inclusive. This bounded calendar is designed for the fixture. For standard year-based time intelligence, create a separate full-year calendar instead, for example with New table and `FullYear = CALENDAR(DATE(2026,1,1),DATE(2026,12,31))`. Mark the appropriate date column as the date table's key when required by the time intelligence feature. Keep only one intended active path to the fact for this exercise.

Create `Recorded events = COALESCE(COUNTROWS(Activity), 0)`. Put Dates[day] on the rows of a matrix with Recorded events in Values. Use the date itself and enable Show items with no data if needed. Filter the report to the known coverage window if using a longer calendar.

The diagram shows the restoration of May 7. A date row exists even when no Activity row references it.

```dot
"May 6" -> "1 event" [label="E04"]
"May 7" -> "0 events" [label="no match"]
"May 8" -> "1 event" [label="E05"]
"0 events" -> "Check coverage" [label="before interpreting"]
```

## Worked example

The week of May 4 has observations on Monday, Tuesday, Wednesday, Friday and Sunday. Monday has two recorded events. Thursday and Saturday have none. Reading the daily counts in order gives 2, 1, 1, 0, 1, 0 and 1. The sum is six events across seven calendar days.

Using distinct dates from Activity instead produces five dates in that week. The reported average becomes six divided by five, or 1.2 events per observed day. The complete-week average is six divided by seven, about 0.86 per calendar day.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-calendar` and add `study.py`, `clean.py`, `bi.py` from `course/examples/_shared`. No packages are needed. Run this in a fresh lab folder. It writes Activity.csv, Learner.csv and Dates.csv. The Python tests verify the data and expected results independently of the BI software. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
first week [2, 1, 1, 0, 1, 0, 1]
missing ['2026-05-07', '2026-05-09', '2026-05-13', '2026-05-14', '2026-05-16', '2026-05-19', '2026-05-21', '2026-05-23']
unmatched key
```

## Reading the result

The rejected timestamp illustrates why formatting a datetime field to look like a date may be insufficient. Inspect the underlying value and convert it before constructing the relationship. Check for duplicate dates, nulls and uncovered event keys.

A zero in this model means zero accepted observations in the file. If a logging outage affected a day, attach an independent coverage label and display a missing status for operational metrics. A completed calendar cannot create evidence that was never collected.

## Interview questions

### Why use Dates[day] instead of Activity[day] on the axis?

The dimension contains all required dates. A fact-derived axis cannot independently restore a day with no facts.

### Can the same calendar represent signup and study time?

They are different roles. Use separate role-playing dimensions or explicit relationship choices and verify filter behavior when comparing both clocks.

### Does a full-year calendar imply full-year data coverage?

No. Restrict visible periods to the documented extract or annotate future and unavailable dates. Otherwise the report can invent months of inactivity.

## Revision

Build a complete calendar. Check date types and relationship direction. Verify a known gap and distinguish zero records from failed coverage.
