{"id": "analysis-tableau", "p": "analysis", "g": "Data analysis", "module": "Business intelligence", "title": "Tableau dimensions measures and filters", "level": "Intermediate", "tags": ["Rebuild weekly activity with Tableau dimensions and measures", "Business intelligence"], "prerequisites": "Dimensional models and conditional counts", "related": ["analysis-star", "analysis-context"], "sources": {"Dimensions and Measures, Blue and Green - Tableau": "https://help.tableau.com/current/pro/desktop/en-us/datafields_typesandroles.htm", "Filter Data from Your Views - Tableau": "https://help.tableau.com/current/pro/desktop/en-us/filtering.htm", "Get Started with Calculations in Tableau - Tableau": "https://help.tableau.com/current/pro/desktop/en-us/calculations_calculatedfields_create.htm", "Tableau's Order of Operations - Tableau": "https://help.tableau.com/current/pro/desktop/en-us/order_of_operations.htm", "Relate Your Data - Tableau": "https://help.tableau.com/current/pro/desktop/en-us/relate_tables.htm", "Aggregate Functions in Tableau - Tableau": "https://help.tableau.com/current/pro/desktop/en-us/calculations_calculatedfields_aggregate_create.htm", "Date Functions - Tableau": "https://help.tableau.com/current/pro/desktop/en-us/functions_functions_date.htm"}, "date": "2027-01-01", "project": true}

## Rebuild weekly activity with Tableau dimensions and measures

A Tableau worksheet plots the sum of a week number and asks the viewer to interpret the height. Week numbers can be stored as integers, yet adding them has no useful meaning for this report. A field's type determines the values it can hold. Its analytical role determines how it participates in the view.

A dimension groups records into categories such as learner or reporting week. A measure supplies a value to aggregate, such as seconds. Discrete fields create headers and continuous fields create axes. These choices are related but distinct. A date dimension can provide discrete Monday headers or a continuous timeline. Choose the representation that makes the reporting intervals easy to compare.

## Create a worksheet from the synthetic CSVs

Run the Python lab. In Tableau Desktop connect to the text file Activity.csv. Add Learner.csv as another connection and relate its logical table to Activity on uid. Keep the date as a Date field, seconds numeric and identifiers as string dimensions. Use the uid field from Activity for counting. If Tableau has renamed duplicate fields, insert the field by dragging it into the calculation editor.

Create a calculated field named Week starting with `DATETRUNC('week', [day], 'monday')`. Create a second named Active learners with `COUNTD(IF [seconds] >= 300 THEN [uid] END)`. Drag Week starting to Columns as a discrete exact date. Put Active learners on Rows, choose Bar on Marks and show mark labels. Put device on Filters and show its filter control. Keep All selected for the first comparison.

The diagram shows that the condition is inside the count. A second measure can still use all accepted durations because the short events remain available in the view.

```dot
"Activity rows" -> "Monday headers" [label="truncate date"]
"Monday headers" -> "Active learners" [label="conditional COUNTD"]
"Monday headers" -> "All study seconds" [label="SUM"]
```

## Worked example

Add SUM of seconds to Tooltip. The May 4 mark should display three active learners and 2,400 total seconds. If you instead drag seconds onto Filters and keep only values of 300 or more, the count stays three but the tooltip falls to 2,220. The two short events have been filtered out of both measures.

Clear the duration filter. Select desktop. May 4 now has one active learner, L2, and 480 seconds from the 420-second and 60-second events. The three desktop counts should read one, two and zero. A 299-second observation in the last week keeps a desktop mark in the source.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-tableau` and add `study.py`, `clean.py`, `bi.py` from `course/examples/_shared`. No packages are needed. Run this in a fresh lab folder. It writes Activity.csv, Learner.csv and Dates.csv. The Python tests verify the data and expected results independently of the BI software. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
None [(3, 2400), (4, 2281), (2, 2109)]
desktop [(1, 480), (2, 1321), (0, 299)]
```

## Reading the result

Open View Data for May 11 and compare the contributing learner IDs with the Python checks. If every mark shows one person, inspect the Marks card for an accidental learner dimension on Detail. That extra dimension splits each weekly group into separate learner marks.

If an entire category lacks any source record, a conditional count alone cannot manufacture the missing header. Use the supplied Dates table to define the calendar when a complete axis is required. Specify whether an absent observation should appear as zero or unavailable.

## Interview questions

### Why distinguish discrete from dimension?

Dimension describes grouping and discrete describes display as separate headers. A continuous date can still describe when an observation occurred. Inspect the field role and display setting separately.

### Why put the condition inside COUNTD?

It changes the population for that measure alone. A worksheet filter also changes unrelated totals such as seconds. Use the broader filter only when every measure should narrow.

### How would you investigate a Tableau and SQL mismatch?

Compare first weekday, date type, data source filters, relationship keys and the view's level of detail. Then reconcile a single Monday and device using the underlying IDs before comparing grand totals.

## Revision

Choose roles and display types independently. Set Monday explicitly. Test conditional counts against worksheet filters and inspect contributing rows.
