{"id": "analysis-audit", "p": "analysis", "g": "Data analysis", "module": "Analytical thinking", "title": "Audit a synthetic study activity dataset", "level": "Intermediate", "tags": ["Decide whether the reported decline survives an audit", "Analytical thinking"], "prerequisites": "UTC windows, CSV files and reconciliation", "related": ["analysis-reconcile", "analysis-outliers", "analysis-denominators"], "sources": {"csv — CSV File Reading and Writing — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/csv.html", "The Government Data Quality Framework - GOV.UK": "https://www.gov.uk/government/publications/the-government-data-quality-framework/the-government-data-quality-framework", "The AQuA Book - GOV.UK": "https://www.gov.uk/government/publications/the-aqua-book-guidance-on-producing-quality-analysis-for-government", "How to set performance metrics for your service - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/measuring-success/how-to-set-performance-metrics-for-your-service"}, "date": "2027-01-01", "project": true}

## Decide whether the reported decline survives an audit

The study team is considering rolling back a change because active learners fell from four to two. They need a defensible account of what changed, how reliable the count is and what to investigate next. Treat this as a miniature audit. Preserve the source, explain every exclusion, reproduce the result from the exported table and write a decision with limits.

Freeze the May 4 through May 24 UTC extract. The five raw tables cover signups, openings, deliveries, assignments and experiment arms. The cleaning step creates an activity table with one row per accepted study event and a separate exception ledger. Keep the source and both products together. Record the extraction window and version of the cleaning rule with the report.

## Recalculate after the file boundary

An in-memory calculation can succeed while the delivered file contains an extra header, stale rows or seconds interpreted as strings. Reopen the file as the next analyst would. Check column order and identity, convert week and seconds back to integers and derive the active sets again. In this fixture weeks begin on Monday at midnight UTC. A qualifying event lasts at least 300 seconds and has already passed the 7,200-second ceiling.

The diagram shows two independent routes to the decision. The clean report answers the defined question. A sensitivity calculation asks whether plausible corrections to known bad timers would reverse its direction.

```dot
"21 deliveries" -> "Activity CSV" [label="16 accepted"]
"21 deliveries" -> "Exceptions" [label="5 logged"]
"Activity CSV" -> "Observed 4 to 2" [label="unique learners"]
"Exceptions" -> "Scenario bounds" [label="E10 and E16"]
"Observed 4 to 2" -> "Investigate" [label="decline"]
"Scenario bounds" -> "Investigate" [label="uncertainty"]
```

## Worked example

Follow E09 from its raw delivery through session S09 to learner L5. Its 300 seconds qualify. E11 adds another 720 seconds for L5 that week. Count both durations, then insert L5 once into the active set. Week two has five accepted rows, 2,281 seconds and four qualifying people. Week three also has five rows but only L1 and L6 qualify.

Hold the orphan unresolved and vary only two known timer defects. Restoring L4's missing E10 as a qualifying session can raise week two to five. Repairing L2's E16 can raise week three to three. Under those scenarios the smallest decline is one learner and the largest is three. These are conditional bounds, not a confidence interval for an entire population.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-audit` and add `study.py`, `clean.py`, `activity.py` from `course/examples/_shared`. No packages are required. This writes seven CSV files into the fresh lab directory, replacing files with those names. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
{'eid': 'E09', 'sid': 'S09', 'uid': 'L5', 'started': '2026-05-12T12:00:00Z', 'week': 2, 'seconds': 300}
1 6 2400 ['L1', 'L2', 'L4']
2 5 2281 ['L1', 'L2', 'L3', 'L5']
3 5 2109 ['L1', 'L6']
change -3 -1
```

## Reading the result

Deliver `activity.csv` and `exceptions.csv` alongside the five unchanged source tables. In the raw events file a blank seconds field represents unknown. Never import it as a measured zero. A failed round trip should stop distribution until the mismatch has been traced to parsing or export.

## Stakeholder note

Observed weekly activity fell by two learners while measured study time fell by 172 seconds. The direction survives both timer corrections considered here. Investigate the orphan session, confirm telemetry coverage by client version and review the two near-threshold observations of 240 and 299 seconds. Defer a rollback based on this report alone. The extract contains only six learners and no evidence linking the movement to the change.

## Interview questions

### What would you send to a reviewer first?

Include the metric definition, file inventory, decision, control totals and exception counts. If access to raw rows is restricted, share aggregated evidence and arrange an authorized review.

### What happens if the orphan proves to be a real week-three session?

Establish its learner and start. An already active learner adds no new person. A different eligible learner may narrow the decline further, requiring new bounds.

### Can this audit establish a causal effect?

It checks measurement and selected scenarios. Attribution needs evidence such as a valid comparison group, exposure timing and comparable observation windows. With those missing, keep the recommendation investigative.

## Revision

Preserve inputs and exceptions. Verify the delivered file independently. Bound specific unknowns. Explain what evidence would change the decision.
