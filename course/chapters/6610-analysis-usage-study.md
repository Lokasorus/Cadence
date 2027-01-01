{"id": "analysis-usage-study", "p": "analysis", "g": "Data analysis", "module": "Analytics portfolio", "title": "Deliver a Cadence usage study with synthetic data", "level": "Advanced", "tags": ["Package a usage study another analyst can reproduce", "Analytics portfolio"], "prerequisites": "Python snapshots, SQLite aggregates and evidence review", "related": ["analysis-pipeline", "analysis-dashboard", "analysis-drop", "analysis-brief"], "sources": {"The AQuA Book - GOV.UK": "https://www.gov.uk/government/publications/the-aqua-book-guidance-on-producing-quality-analysis-for-government", "Communicating quality, uncertainty and change – Government Analysis Function": "https://analysisfunction.civilservice.gov.uk/policy-store/communicating-quality-uncertainty-and-change/", "Built-in Aggregate Functions": "https://www.sqlite.org/lang_aggfunc.html", "csv — CSV File Reading and Writing — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/csv.html"}, "date": "2027-01-01", "project": true}

## Package a usage study another analyst can reproduce

A hiring reviewer opens a portfolio and sees a polished chart with no way to recover the underlying numbers. The strongest final project is a small study that another person can rerun, challenge and explain. Package the synthetic source, versioned transformations, an independently expressed SQL aggregation, a CSV table and a short decision memo.

The decision is whether to investigate the recorded drop before testing a reminder. Keep the same Monday UTC windows and the minimum of 300 seconds on one accepted study event. Compare the weeks of May 11 and May 18. All inputs are fictional. The portfolio demonstrates an investigative workflow and makes no claim about real Cadence usage.

## Build the evidence bundle

The pipeline saves the original delivery records and a cleaned snapshot with a ledger of exclusions. Load that saved result into a temporary SQLite database with event identity enforced. Calculate accepted event counts, measured time and distinct qualifying learners. Recalculate active sets with the original Python implementation. Compare the SQL results to the weekly workbook controls and read the exported table back.

The diagram shows two checks at different boundaries. The SQL and Python counts share the same cleaning policy, so agreement cannot validate every source assumption. The independently reviewed controls and event traces provide additional evidence.

```dot
"Frozen source" -> "Versioned snapshot" [label="clean and log"]
"Versioned snapshot" -> "SQL table" [label="event keys"]
"Frozen source" -> "Python sets" [label="weekly rules"]
"SQL table" -> "Memo and CSV" [label="counts"]
"Python sets" -> "Memo and CSV" [label="verify"]
```

## Worked example

Read the three output rows in order. Six accepted events in the first week contribute 2,400 seconds and three active learners. The second week has five events, 2,281 seconds and four active learners. The third has five events, 2,109 seconds and two active learners.

The last two weeks differ by 172 seconds, or about 7.54 percent of the earlier total, while the active count drops 50 percent. One event lies only a second below the cutoff. A hypothetical 299-second rule would count L5 and narrow the decline to one learner. The altered rule is a sensitivity check. The official report retains 300 seconds.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-usage-study` and add `study.py`, `clean.py`, `pipeline.py` from `course/examples/_shared`. Use a fresh folder with no study subdirectory. SQLite 3.45.3 was used. No packages are required. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
[(1, 6, 2400, 3), (2, 5, 2281, 4), (3, 5, 2109, 2)]
Synthetic Cadence study, May 4 to 24, 2026 UTC. Snapshot v1.
One qualifying event of 300 seconds or more per active learner-week.
Weekly active learners moved from 4 to 2 in the last two weeks.
Measured seconds changed by -7.54%.
The extract excludes 5 deliveries.
Review missing and invalid timers before proposing reminders.
Six synthetic learners cannot establish a product effect.
```

## Reading the result

Open `study/memo.txt` and `study/weekly.csv`. Follow the current pointer to the version containing raw.json and clean.json. Check the issue list against E01, E10, E16, E19 and E20. The final injected conflict leaves a failed test version outside the current evidence. Exclude that test directory from a presentation copy and preserve it only as a failure demonstration.

A reproducible submission includes the code, the command, dependencies, source assumptions and the reviewed result. Use the companion executive dashboard exercise to visualize the same three weekly counts. Keep the full bundle synthetic, and remove the local lab after review.

## Interview questions

### What proves the CSV matches the query?

The script parses the saved rows and compares their ordered integer tuples with the SQL result. A separately computed active-set check catches some mistakes in aggregation.

### What remains unverified despite those checks?

The producer's completeness and the correctness of the shared cleaning policy. Validate those with independent source records, ownership checks and controlled observations in a real project.

### What would change the recommendation?

A corrected source showing stable return behavior would reduce the case for intervention. A persistent decline after measurement review would justify targeted discovery and a separately designed experiment.

## Revision

Deliver code, frozen inputs, controls, exported evidence and a decision. Verify the received file. State shared assumptions and what would change the conclusion.
