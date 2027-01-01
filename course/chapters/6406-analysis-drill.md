{"id": "analysis-drill", "p": "analysis", "g": "Data analysis", "module": "Business intelligence", "title": "Power BI drilldown and interactions", "level": "Intermediate", "tags": ["Follow a weekly total down to the events behind it", "Business intelligence"], "prerequisites": "DAX measures and model relationships", "related": ["analysis-context", "analysis-calendar"], "sources": {"Use Drill Mode to Explore Visuals in Power BI Service - Power BI | Microsoft L": "https://learn.microsoft.com/en-us/power-bi/consumer/end-user-drill", "Drillthrough in Power BI Reports: Navigate to Detailed Insights - Power BI | M": "https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-drillthrough", "Change How Visuals Interact in a Report - Power BI | Microsoft Learn": "https://learn.microsoft.com/en-us/power-bi/create-reports/service-reports-visual-interactions", "Measures in Power BI Desktop - Power BI | Microsoft Learn": "https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-measures"}, "date": "2027-01-01", "project": true}

## Follow a weekly total down to the events behind it

A manager selects the tallest weekly column, then sees fewer records in the detail table than expected. A chart may highlight related values, filter a visual to a subset or navigate to a more detailed page. These interactions answer different questions. Configure the intended behavior and test the records a user can actually see.

Drilldown moves within a hierarchy on one visual, such as week to date. Drillthrough navigates to another page with selected filter values. Cross-filtering changes the data available to another visual. Cross-highlighting can retain its full scale while emphasizing the selected contribution. A highlighted bar can therefore look larger than the amount currently in focus.

## Build an overview and detail page

Run the lab first. In Power BI Desktop use Get data, Text/CSV to import Activity, Learner and Dates from the generated files. Use those exact table names. Set all day, monday and joined fields to Date, seconds to Whole number and the remaining fields to Text. Create active one-to-many relationships from Learner[uid] to Activity[uid] and Dates[day] to Activity[day], filtering toward Activity only. Remove unintended automatic relationships.

Create `Active learners = COALESCE(CALCULATE(DISTINCTCOUNT(Activity[uid]), KEEPFILTERS(Activity[seconds] >= 300)), 0)` and `Event count = COALESCE(COUNTROWS(Activity),0)`. On an Overview page place Dates[monday] followed by Dates[day] on a clustered column chart axis. Use the individual date fields. Add Active learners as the value. Add a Learner[device] slicer, an Event count card and a table with Activity[eid], Activity[uid] and Activity[seconds]. Set seconds to Do not summarize.

Select the chart, open Format and Edit interactions and choose Filter for the table and card. Create a Details page with Dates[monday] in the drillthrough field well and keep other filters enabled. Add the same event table and a back button. Start at the week level. Right-click the May 11 bar and drill through to Details.

The diagram separates going deeper in time from opening the supporting rows. The route determines which question the next view answers.

```dot
"May 11 week" -> "Daily columns" [label="drill down"]
"May 11 week" -> "Event table" [label="cross-filter"]
"May 11 week" -> "Details page" [label="drillthrough"]
"Details page" -> "Overview" [label="back"]
```

## Worked example

May 11 has five accepted events and four distinct active learners over the entire week. Apply the desktop slicer first. The weekly bar becomes two people. Select that week with drill mode off and expect three rows in the table, E09, E11 and E12. L5 accounts for the first two. The Event count card must read three.

Turn drill mode on and descend within that week. The same desktop learners appear across May 12, 15 and 17. Each of those days has one active learner. Summing the daily heights gives three, while the distinct weekly audience is still two.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-drill` and add `study.py`, `clean.py`, `bi.py` from `course/examples/_shared`. No packages are needed. Run this in a fresh lab folder. It writes Activity.csv, Learner.csv and Dates.csv. The Python tests verify the data and expected results independently of the BI software. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
week (5, 2281, 5, 4) selection (3, 1321, 3, 2)
['E09', 'E11', 'E12']
['2026-05-12', '2026-05-15', '2026-05-17']
```

## Reading the result

If Details shows five rows instead of three, check whether the device filter traveled with the week. If it shows six desktop rows, verify that the drillthrough key uses the exact Monday field from the source visual. If the card remains at sixteen, inspect Edit interactions before rewriting the measure.

Use Back, clear the week selection and remove the device filter. The unfiltered card should recover sixteen events. Retest navigation after changing the axis hierarchy. A detail page can retain unexpected restrictions if page filters duplicate the incoming context.

## Interview questions

### Why can a table have more rows than the active card?

The table is at event grain. A person can contribute several events, including short ones. Show both measures with explicit labels.

### How do you distinguish highlighting from filtering?

Inspect whether unrelated rows remain visible and whether the receiving total changes. Choose filtering for an audit table where users expect only matching records.

### How would you test a stale drillthrough state?

Open two different weeks in sequence with different device filters. Confirm the exact event IDs on each visit and verify the unfiltered state on return.

## Revision

Define each interaction. Test a known slice by event ID. Separate daily and weekly uniqueness and provide a reliable path back.
