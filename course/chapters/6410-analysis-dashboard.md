{"id": "analysis-dashboard", "p": "analysis", "g": "Data analysis", "module": "Business intelligence", "title": "Build an executive activity dashboard", "level": "Advanced", "tags": ["Deliver a decision-ready weekly activity dashboard", "Business intelligence"], "prerequisites": "Power BI measures, filters and accessibility", "related": ["analysis-drill", "analysis-accessible", "analysis-visibility"], "sources": {"Tips for Designing a Great Power BI Dashboard - Power BI | Microsoft Learn": "https://learn.microsoft.com/en-us/power-bi/create-reports/service-dashboards-design-tips", "Intro to dashboards for Power BI designers - Power BI | Microsoft Learn": "https://learn.microsoft.com/en-us/power-bi/create-reports/service-dashboards", "Change How Visuals Interact in a Report - Power BI | Microsoft Learn": "https://learn.microsoft.com/en-us/power-bi/create-reports/service-reports-visual-interactions", "Design Power BI Reports for Accessibility - Power BI | Microsoft Learn": "https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-accessibility-creating-reports", "Create a Dashboard - Tableau": "https://help.tableau.com/current/pro/desktop/en-us/dashboards_create.htm"}, "date": "2027-01-01", "project": true}

## Deliver a decision-ready weekly activity dashboard

The product lead has five minutes to decide whether to investigate a drop in study activity. A screen full of totals can hide the decision. The report should show the movement, identify where it occurred and expose the evidence needed to challenge its interpretation. Use a single synthetic snapshot so every visual can be reconciled by hand.

Build a weekly trend, a signup-device selector, a change statement and a detail table. Separate the unit of activity from its volume. Active learners are distinct people with at least one accepted five-minute observation in the week. Accepted events and seconds include shorter valid observations too. Display the definition, UTC dates and exclusion note without requiring a hover.

## Build the report in Power BI

Run the lab first. In Power BI Desktop use Get data, Text/CSV to import Activity, Learner and Dates from the generated files. Use those exact table names. Set all day, monday and joined fields to Date, seconds to Whole number and the remaining fields to Text. Create active one-to-many relationships from Learner[uid] to Activity[uid] and Dates[day] to Activity[day], filtering toward Activity only. Remove unintended automatic relationships.

Create the following measures individually. Use Dates[monday] as a plain date on a clustered column chart with Active learners as the value. Give the vertical scale a zero baseline. Put Learner[device] in a single-select slicer with a clear option. Use a table with Monday and all three measures. Choose Filter in Edit interactions for both recipients of the slicer.

- `Active learners = COALESCE(CALCULATE(DISTINCTCOUNT(Activity[uid]), KEEPFILTERS(Activity[seconds] >= 300)), 0)`
- `Accepted events = COALESCE(COUNTROWS(Activity),0)`
- `Recorded seconds = COALESCE(SUM(Activity[seconds]),0)`

Use the title Weekly active learners and identify May 4–24, 2026 UTC as the covered period. Put the chart before the table in reading order. Add the exclusion note and a comparison of the last two rows. This is a report page. A Power BI service dashboard is a separate surface for pinned tiles. Nothing needs to be published for this exercise.

The diagram follows the selection to every displayed result. The independent browser example builds a local interactive equivalent from the same files. It lets you test filter behavior without a licensed desktop environment.

```dot
"Device selection" -> "Eligible events" [label="learner key"]
"Eligible events" -> "Weekly trend" [label="qualifying people"]
"Eligible events" -> "Detail rows" [label="events and seconds"]
"Weekly trend" -> "Change statement" [label="last two weeks"]
```

## Worked example

With All devices, weekly people are 3, 4 and 2. The change from four to two is minus two people, or minus 50 percent. Select Mobile. The weekly counts are 2, 2 and 2. Select Desktop and they are 1, 2 and 0. The observed decrease comes from learners who registered on desktop.

Look at the final desktop row. One accepted event remains with 299 seconds. The activity count is zero because that observation misses the minimum by a second. The data also contains a rejected long timer for a desktop registration. Investigate measurement and threshold sensitivity before concluding that desktop users abandoned study.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-dashboard` and add `study.py`, `clean.py`, `bi.py` from `course/examples/_shared`. Install `python -m pip install playwright==1.66.1` and `python -m playwright install chromium`, or set CHROME_BIN to a local Chrome executable. The lab writes three CSVs and dashboard.html. Open dashboard.html in a browser after the test. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
desktop [1, 2, 0]
mobile [2, 2, 2]
all [3, 4, 2]
```

## Reading the result

The test independently checks every numeric table cell and chart label after each device selection at 360 and 900 pixels. Clear the filter and confirm the original 50 percent decline returns. The six-person fixed scale is appropriate for this snapshot. Revisit it for a different population.

The local filter runs on a file containing all synthetic rows. It is a presentation control, unsuitable for restricting private data. Native Power BI visuals, service refresh and role enforcement require their own environment. Keep this example offline and remove the generated files after review.

## Interview questions

### Why display accepted seconds alongside active people?

A near-threshold session contributes time even when it contributes no active learner. Showing both makes that distinction visible.

### Could we call the decline a desktop application defect?

The dimension records signup device only. Confirm the actual device and client version at event time before proposing a platform-specific cause.

### What would block distribution after refresh?

Reject inconsistent source totals, stale coverage, broken filters or unauthorized rows. Verify a known slice, its exact event IDs and the restored unfiltered state before releasing the new snapshot.

## Revision

Design around a decision. Reconcile counts and duration. Verify all filters and recovery to the default. Distinguish a presentation filter from an access policy.
