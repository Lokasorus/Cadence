{"id": "analysis-brief", "p": "analysis", "g": "Data analysis", "module": "Analytics portfolio", "title": "Write an analysis brief and acceptance checks", "level": "Beginner", "tags": ["Agree on what evidence would change the decision", "Analytics portfolio"], "prerequisites": "Metric definitions and eligibility windows", "related": ["analysis-decision", "analysis-drop"], "sources": {"How to set performance metrics for your service - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/measuring-success/how-to-set-performance-metrics-for-your-service", "The AQuA Book - GOV.UK": "https://www.gov.uk/government/publications/the-aqua-book-guidance-on-producing-quality-analysis-for-government", "Communicating quality, uncertainty and change – Government Analysis Function": "https://analysisfunction.civilservice.gov.uk/policy-store/communicating-quality-uncertainty-and-change/", "The Government Data Quality Framework - GOV.UK": "https://www.gov.uk/government/publications/the-government-data-quality-framework/the-government-data-quality-framework"}, "date": "2027-01-01", "project": true}

## Agree on what evidence would change the decision

A portfolio reviewer asks for a usage analysis. A common response is to start plotting every available field. The result might describe activity without answering whether anyone should act. A brief is a short agreement about the decision, evidence, assumptions and limits of an analysis. Use it to narrow the deliverable and identify checks that could invalidate the work.

For this portfolio case the product owner has noticed lower recorded study activity. They can spend the next investigation day on telemetry quality or on designing a return intervention. They cannot infer causes from six synthetic learners. The analysis should establish whether the reported decline is reproducible and which records deserve review first.

## Write a usable brief

Decision owner is the study product lead. The audience includes the telemetry engineer and a reviewer unfamiliar with the code. Compare the Monday weeks starting May 11 and May 18, 2026 UTC. Count each registered learner at most once in a week if any linked, accepted study event lasts 300 through 7,200 seconds. Retain short valid observations for a duration comparison.

Deliver a weekly table, an exclusion log, a sensitivity comparison and a short recommendation. The scope excludes causal estimates, contact lists and forecasts. The exercise chooses a triage threshold of a quarter decline alongside unresolved timer or ownership exceptions. A zero previous count requires a separate baseline review. A source-control failure stops reporting before triage.

The diagram makes the distinction between data acceptance and business investigation explicit. An unexpected row count blocks the report. A known, documented invalid timer may itself be a reason to investigate.

```dot
"Review brief" -> "Check extract" [label="keys and counts"]
"Check extract" -> "Hold report" [label="mismatch"]
"Check extract" -> "Compare weeks" [label="passed"]
"Compare weeks" -> "Review timers" [label="drop and defects"]
```

## Worked example

The frozen acceptance sheet specifies twenty-one deliveries, sixteen accepted observations and 6,790 measured seconds. The first and final UTC boundaries are May 4 inclusive and May 25 exclusive. A spot check identifies E18 at 299 seconds as valid but below the cutoff.

The comparison moves from four active learners to two. The decline is two divided by four, or 50 percent of the previous population. E10 and E16 are unresolved measurements and E20 lacks a matching session. The triage rule therefore directs the next investigation day to measurement quality. The rule would reach the threshold exactly for a move from four to three.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-brief` and add `study.py`, `clean.py` from `course/examples/_shared`. No third-party packages are needed. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
review timers
hold report
```

## Reading the result

Removing the orphan leaves the same accepted rows and active counts. The delivery control still blocks the file because this snapshot has changed. A reviewer can now ask whether the producer corrected the source or whether transport lost a record. For a new approved extract, revise the controls against its manifest.

Include a short acceptance log naming the data version, reviewer, rerun command and any unresolved conditions. The lab checks numerical evidence. A human still has to decide whether the question, exclusions and proposed action fit the intended use.

## Interview questions

### Why define the decision before the chart?

It identifies both relevant measures and the cost of a wrong conclusion. If the action is capacity planning, the required evidence changes to load and concurrency.

### Is a 25 percent decline a universal alarm threshold?

It is an explicit assumption for this exercise. Calibrate a real rule using historical variability, population size and investigation capacity.

### What would you do if the reviewer changes the cutoff after seeing the answer?

Keep the original contract and baseline result. Label the alternate cutoff as sensitivity analysis and get agreement on a new definition before using it in future reporting.

## Revision

Name the owner and action. Freeze definitions and controls. Separate report acceptance from business triage. Include a case that must fail.
