{"id": "analysis-context", "p": "analysis", "g": "Data analysis", "module": "Business intelligence", "title": "Filter context and evaluation context", "level": "Advanced", "tags": ["Control which filters survive a denominator change", "Business intelligence"], "prerequisites": "DAX measures, dimensions and slicers", "related": ["analysis-measures", "analysis-star"], "sources": {"CALCULATE function (DAX) - DAX | Microsoft Learn": "https://learn.microsoft.com/en-us/dax/calculate-function-dax", "KEEPFILTERS function (DAX) - DAX | Microsoft Learn": "https://learn.microsoft.com/en-us/dax/keepfilters-function-dax", "REMOVEFILTERS function (DAX) - DAX | Microsoft Learn": "https://learn.microsoft.com/en-us/dax/removefilters-function-dax", "DIVIDE function (DAX) - DAX | Microsoft Learn": "https://learn.microsoft.com/en-us/dax/divide-function-dax", "DISTINCTCOUNT function (DAX) - DAX | Microsoft Learn": "https://learn.microsoft.com/en-us/dax/distinctcount-function-dax"}, "date": "2027-01-01", "project": true}

## Control which filters survive a denominator change

A device report shows 100 percent for every row. The numerator counts active learners on the current device. The denominator uses the same measure in the same cell. Both inherit the device filter, so they describe identical people. The intended denominator was all active learners in the selected week, across signup devices.

Filter context is the set of restrictions under which a measure is evaluated. A matrix row, a slicer and a relationship can all contribute. Row context means the current row being evaluated, such as the row of a calculated column or an iterator. A row context alone does not automatically reduce every aggregation to that row. CALCULATE changes filter context and can transition row context into filters.

## Remove only the intended filter

Run the lab first. In Power BI Desktop use Get data, Text/CSV to import Activity, Learner and Dates from the generated files. Use those exact table names. Set all day, monday and joined fields to Date, seconds to Whole number and the remaining fields to Text. Create active one-to-many relationships from Learner[uid] to Activity[uid] and Dates[day] to Activity[day], filtering toward Activity only. Remove unintended automatic relationships.

Use New measure once for each expression. Put Dates[monday] on rows and Learner[device] on columns in a matrix. Format Device share as a percentage. Place the two counts and share in Values.

- `Active learners = COALESCE(CALCULATE(DISTINCTCOUNT(Activity[uid]), KEEPFILTERS(Activity[seconds] >= 300)), 0)`
- `Across devices = CALCULATE([Active learners], REMOVEFILTERS(Learner[device]))`
- `Device share = DIVIDE([Active learners], [Across devices])`

The diagram starts with a week and a device. Removing just the device restriction preserves the week. Clearing the entire date table would change the question to a comparison against a different period. REMOVEFILTERS on device also removes an ordinary device slicer on that same column. Explain this to the reader.

```dot
"Week 1 and desktop" -> "1 learner" [label="both filters"]
"Week 1 and desktop" -> "Week 1" [label="remove device"]
"Week 1" -> "3 learners" [label="keep dates"]
"1 learner" -> "33.33 percent" [label="numerator"]
"3 learners" -> "33.33 percent" [label="denominator"]
```

## Worked example

In week one desktop contributes L2. Removing the device filter adds L1 and L4, yielding three unique people. Desktop share is one third. Removing both date and device restrictions instead gives six people, yielding one sixth. Keeping every filter returns one divided by one. The same numerator supports three different percentages.

Now set a numeric seconds slicer to at least 600. In week one the mobile learners L1 and L4 still qualify. Desktop has none. KEEPFILTERS intersects the existing minimum with the measure's 300-second rule. A plain replacement on that same column could bring L2's 420-second event back.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-context` and add `study.py`, `clean.py`, `bi.py` from `course/examples/_shared`. No packages are needed. Run this in a fresh lab folder. It writes Activity.csv, Learner.csv and Dates.csv. The Python tests verify the data and expected results independently of the BI software. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
['L2'] ['L1', 'L2', 'L4']
2026-05-04 33.33% 66.67%
2026-05-11 50.00% 50.00%
2026-05-18 0.00% 100.00%
```

## Reading the result

At a minimum of 901 the entire denominator disappears. DIVIDE with no alternative returns blank for a zero denominator. Preserve that distinction from a zero numerator with eligible people. Label the slicer and the share definition together.

Shares sum to one in this example because device at registration assigns each learner to exactly one category. If the same person can study on multiple devices, the distinct sets may overlap. Then each share is a reach measure and the sum can exceed one.

## Interview questions

### Why can a matrix total disagree with the average of device shares?

It evaluates the measure in the combined context. A total across all signup devices divides the complete selected audience by itself, yielding one when people exist.

### When is KEEPFILTERS necessary?

When a new condition on a filtered column should narrow the allowed values. For an intentional override, document the replacement and test an existing stricter filter.

### How would you investigate a percentage that ignores a device slicer?

Identify the exact field behind the slicer, inspect the relationship and display both counts. If the denominator must follow selected devices while ignoring the current row, design and test that selection policy separately.

## Revision

Write the denominator in words. Trace inherited filters. Remove only intended columns and test a stricter filter plus an empty population.
