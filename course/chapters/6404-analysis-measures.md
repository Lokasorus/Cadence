{"id": "analysis-measures", "p": "analysis", "g": "Data analysis", "module": "Business intelligence", "title": "DAX measures and calculated columns", "level": "Intermediate", "tags": ["Choose a stored row label or a recalculated measure", "Business intelligence"], "prerequisites": "Power BI relationships and aggregate counts", "related": ["analysis-star", "analysis-aggregate"], "sources": {"Measures in Power BI Desktop - Power BI | Microsoft Learn": "https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-measures", "Using calculated columns in Power BI Desktop - Power BI | Microsoft Learn": "https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-calculated-columns", "DISTINCTCOUNT function (DAX) - DAX | Microsoft Learn": "https://learn.microsoft.com/en-us/dax/distinctcount-function-dax", "KEEPFILTERS function (DAX) - DAX | Microsoft Learn": "https://learn.microsoft.com/en-us/dax/keepfilters-function-dax", "COALESCE function (DAX) - DAX | Microsoft Learn": "https://learn.microsoft.com/en-us/dax/coalesce-function-dax", "COUNTROWS function (DAX) - DAX | Microsoft Learn": "https://learn.microsoft.com/en-us/dax/countrows-function-dax", "DIVIDE function (DAX) - DAX | Microsoft Learn": "https://learn.microsoft.com/en-us/dax/divide-function-dax"}, "date": "2027-01-01", "project": true}

## Choose a stored row label or a recalculated measure

A dashboard author needs a slicer for short versus qualifying events and a card for active learners. Both refer to the same five-minute threshold. Yet they operate at different levels. An event's label describes one row. The number of active people depends on the combination of dates, devices and other report filters.

In an imported Power BI model a calculated column evaluates an expression for every row during processing and stores the results. A measure evaluates an expression for a particular query context. A column can provide categories for a slicer. A measure can answer a question for each group in a matrix and recompute the total over all selected data.

## Create a label and three measures

Run the lab first. In Power BI Desktop use Get data, Text/CSV to import Activity, Learner and Dates from the generated files. Use those exact table names. Set all day, monday and joined fields to Date, seconds to Whole number and the remaining fields to Text. Create active one-to-many relationships from Learner[uid] to Activity[uid] and Dates[day] to Activity[day], filtering toward Activity only. Remove unintended automatic relationships.

Select Activity and use New column for `Study band = IF(Activity[seconds] >= 300, "Qualifying", "Short")`. This formula relies on the import contract excluding missing durations. Next use New measure separately for each expression below. DAX is the formula language used by the model.

- `Accepted events = COALESCE(COUNTROWS(Activity), 0)`
- `Study minutes = DIVIDE(SUM(Activity[seconds]), 60)`
- `Active learners = COALESCE(CALCULATE(DISTINCTCOUNT(Activity[uid]), KEEPFILTERS(Activity[seconds] >= 300)), 0)`

Add Study band to a slicer. Place Dates[monday] on matrix rows and the three measures in Values. Clear the slicer for the initial check. The diagram traces how a stored label filters events while the active measure counts people inside those events.

```dot
"16 events" -> "12 qualifying" [label="stored label"]
"16 events" -> "4 short" [label="stored label"]
"12 qualifying" -> "6 people" [label="distinct uid"]
"4 short" -> "0 active" [label="apply threshold"]
```

## Worked example

Week one has six accepted rows totaling 2,400 seconds. The measures show six events, forty minutes and three active learners. Select Qualifying. Four rows remain with 2,220 seconds. The event count falls to four and time falls to 37 minutes. The count of active learners stays three.

Select Short. The two remaining week-one events have 120 and 60 seconds. They contribute three minutes and no active learners under the event-based filter. L2 also has a qualifying event elsewhere in the week. The slicer has removed that evidence from the current calculation.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-measures` and add `study.py`, `clean.py`, `bi.py` from `course/examples/_shared`. No packages are needed. Run this in a fresh lab folder. It writes Activity.csv, Learner.csv and Dates.csv. The Python tests verify the data and expected results independently of the BI software. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
None 6 40.0 3
Qualifying 4 37.0 3
Short 2 3.0 0
weekly [3, 4, 2] sum 9
```

## Reading the result

The matrix grand total for active learners should be six even though the three displayed rows sum to nine. The total reevaluates DISTINCTCOUNT with all selected weeks present. A learner active in three weeks contributes one person to the period. If management wants learner-weeks, label and calculate that measure separately.

A calculated column takes storage and its label stays fixed until recalculation. A user-adjustable cutoff needs a parameter-driven measure and an explicit policy for the slicer. Changing only the measure can leave a stored label inconsistent with it.

## Interview questions

### Why use COUNTROWS on Activity?

One accepted event occupies one row. If the input becomes a raw delivery feed, retries break the assumption and require upstream reconciliation.

### Can a measure provide categories for a normal slicer?

A slicer needs a field with selectable values. Use a stored category or a separate parameter table and let the measure respond to that selection.

### How would you explain a blank minutes card beside zero learners?

SUM over an empty set can yield a blank while the active measure explicitly supplies zero. Choose a consistent display policy that distinguishes no rows from failed data coverage.

## Revision

Store stable row attributes. Calculate selection-dependent results as measures. Verify an individual cell, a slicer change and the distinct total.
