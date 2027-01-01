{"id": "analysis-star", "p": "analysis", "g": "Data analysis", "module": "Business intelligence", "title": "Facts dimensions and star schemas", "level": "Beginner", "tags": ["Model study activity around one measurable event", "Business intelligence"], "prerequisites": "Keys, event grain and aggregate measures", "related": ["analysis-grain", "analysis-merge"], "sources": {"Understand star schema and the importance for Power BI - Power BI | Microsoft ": "https://learn.microsoft.com/en-us/power-bi/guidance/star-schema", "Model relationships in Power BI Desktop - Power BI | Microsoft Learn": "https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-relationships-understand", "Measures in Power BI Desktop - Power BI | Microsoft Learn": "https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-measures"}, "date": "2027-01-01", "project": true}

## Model study activity around one measurable event

A report author wants device filters to affect study time and task completion. Combining event rows and assignments into one flat file repeats every study observation for each task belonging to the same learner. A bar chart can look persuasive even while displaying inflated seconds. Design the model around what one measurement means before adding visuals.

A fact table records observations at a declared grain. Here Activity holds one accepted study event with its event key, learner key, UTC date and duration. A dimension describes entities used to group or filter those observations. Learner holds a single registration per uid. Dates contains one row per calendar date and a field identifying the Monday that starts the week. A star schema puts dimensions around a central fact.

## Make the filter path explicit

Run the lab first. In Power BI Desktop use Get data, Text/CSV to import Activity, Learner and Dates from the generated files. Use those exact table names. Set all day, monday and joined fields to Date, seconds to Whole number and the remaining fields to Text. Create active one-to-many relationships from Learner[uid] to Activity[uid] and Dates[day] to Activity[day], filtering toward Activity only. Remove unintended automatic relationships.

In Model view confirm that the one end of each relationship sits on a dimension and the many end sits on Activity. For a test measure select New measure and enter `Study seconds = SUM(Activity[seconds])`. Build a matrix with Dates[monday] as rows, Learner[device] as columns and Study seconds as values. Use the plain Monday field rather than its automatic hierarchy.

The diagram shows two filters converging on the same facts. Week and device restrict different attributes. Their intersection selects the events used by the measure. Task assignments would require their own fact table.

```dot
"Learner 6" -> "Activity 16" [label="uid"]
"Dates 21" -> "Activity 16" [label="day"]
"Activity 16" -> "Study seconds" [label="sum"]
```

## Worked example

For the week starting May 11 select desktop. The eligible learner IDs from the device dimension are L2 and L5. The date filter spans May 11 through May 17. Three observations satisfy both filters. E09 contributes 300 seconds, E11 contributes 720 and E12 contributes 301. The matrix cell should display 1,321 seconds.

The same week has 960 mobile seconds, so the row total is 2,281. Clear the week and device filters. The grand total should return to 6,790. A repeated grand total in every cell is a strong clue that a filter path is missing or inactive.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-star` and add `study.py`, `clean.py`, `bi.py` from `course/examples/_shared`. No packages are needed. Run this in a fresh lab folder. It writes Activity.csv, Learner.csv and Dates.csv. The Python tests verify the data and expected results independently of the BI software. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
2026-05-04 [1920, 480] 2400
2026-05-11 [960, 1321] 2281
2026-05-18 [1810, 299] 2109
nonunique dimension
unmatched key
```

## Reading the result

The generated tables deliberately keep device at signup grain. If the question concerns hardware used during an event, capture that attribute on the event or reference a device dimension from the fact. A registration's current device cannot recover historical usage.

For tasks create a separate fact linked to Learner. Only connect Dates if there is an actual assignment or completion date for the question. The available done flag describes a snapshot. An invented date relationship would suggest a history the source cannot support.

## Interview questions

### Why is Monday unsuitable as the one-side key in Dates?

Each Monday value appears on seven dates. Relate the unique day field and use Monday only for grouping. A separate one-row-per-week dimension would need a matching week key.

### Why might an inner merge hide a bad model?

It silently drops facts with missing dimension records. Audit unmatched IDs and compare the original total before applying filters.

### When is a flat file reasonable?

A small export at one consistent grain with validated many-to-one attributes can be convenient. As independent measures and reusable filters accumulate, separate dimensions and facts make ownership and aggregation easier to inspect.

## Revision

Declare the fact grain. Validate dimension keys. Trace filter directions and verify a known cell, its row total and the grand total.
