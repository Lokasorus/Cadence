{"id": "analysis-drop", "p": "analysis", "g": "Data analysis", "module": "Product and business metrics", "title": "Investigate a drop in weekly usage", "level": "Advanced", "tags": ["Explain a fall from four active learners to two", "Product and business metrics"], "prerequisites": "Active sets, cohort retention and segmentation", "related": ["analysis-engagement", "analysis-cohort", "analysis-mix", "analysis-dashboard"], "sources": {"The Government Data Quality Framework - GOV.UK": "https://www.gov.uk/government/publications/the-government-data-quality-framework/the-government-data-quality-framework", "How to set performance metrics for your service - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/measuring-success/how-to-set-performance-metrics-for-your-service", "Amplitude · Interpret your retention analysis": "https://amplitude.com/docs/analytics/charts/retention-analysis/retention-analysis-interpret", "User stickiness - Analytics Help": "https://support.google.com/analytics/answer/12993725?hl=en"}, "date": "2027-01-01", "project": true}

## Explain a fall from four active learners to two

The product lead sees weekly active learners fall by half. A team proposes a reminder campaign. Before designing a response, verify the measurement, separate population changes from changes in behavior and identify which unknowns could alter the decision. Use the six-account synthetic Cadence extract throughout this investigation.

Write the metric contract at the top of the report. Count a learner once per Monday UTC week when an accepted study event reaches at least 300 seconds. Attribute observations to session start. Compare May 11–17 with May 18–24. Registration growth from five to six changes reach as a proportion of the population. It cannot by itself explain a fall in the absolute count.

## Reconcile the movement using sets

Split the prior audience into people who remain active and people who no longer qualify. Split the current audience into retained people and entrants. Check whether entrants are newly registered, returning after a gap or newly crossing the threshold. The net change must equal additions minus losses.

```math
|A_3|-|A_2|=|A_3\setminus A_2|-|A_2\setminus A_3|
```

The diagram accounts for all four prior learners and both current learners. A flat segment can conceal turnover, so inspect IDs before concluding that a group remained behaviorally stable.

```dot
"Prior 4" -> "L1 retained" [label="one"]
"Prior 4" -> "L2 L3 L5" [label="three missing"]
"L1 retained" -> "Current 2" [label="one"]
"L6 enters" -> "Current 2" [label="one"]
```

## Worked example

May 11 has L1, L2, L3 and L5. May 18 has L1 and L6. One new entrant offsets three missing learners. Within mobile registrations, L3 leaves and L6 joins, leaving two in both periods. Among desktop registrations L2 and L5 both leave the qualifying set. Signup device alone does not establish which client they used.

Review each observation. L2 has an invalid 86,400-second timer. L3 records 240 seconds and L5 records 299. Both weeks contain five accepted observations. Accepted time falls from 2,281 to 2,109 seconds, a much smaller relative change than the headline count. The two metrics weight behavior differently.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-drop` and add `study.py`, `clean.py` from `course/examples/_shared`. No third-party packages are needed. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
retained ['L1'] lost ['L2', 'L3', 'L5'] entered ['L6']
desktop ['L2', 'L5'] []
mobile ['L1', 'L3'] ['L1', 'L6']
300 [4, 2] 299 [4, 3] 240 [4, 4]
```

## Reading the result

Lowering the threshold to 299 increases current activity to three. At 240 the totals tie. These are different metric definitions. They demonstrate sensitivity without changing the official KPI. A separate scenario repairs L2's timer to a plausible qualifying value and also raises current activity to three. Neither scenario proves what actually happened.

## Recommendation

Keep the 300-second definition and investigate first. Ask telemetry owners to reproduce the invalid timer and resolve the orphan. Check the missing week-two observation too. Gather client-specific evidence and a longer baseline before attributing the movement to a release or contacting learners. Reissue the report if corrected measurements change the counts.

## Interview questions

### Why can a stable number of measured rows coexist with declining reach?

The distribution of duration and repeated activity per person can change. Distinct thresholds respond to membership rather than the number of event rows.

### How would you prioritize the investigation?

Start with known invalid and missing events and compare coverage by actual client version. Then examine threshold sensitivity and cohort composition. These steps can change the interpretation before any intervention.

### What would justify a reminder experiment?

Confirm a real return problem among reachable learners, check consent and define a comparison group. Measure return behavior and unwanted notifications under an agreed decision rule.

## Revision

Balance retained, missing and entering users. Test recording quality and threshold sensitivity separately. Keep the official definition stable and state the evidence needed for action.
