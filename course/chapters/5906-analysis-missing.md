{"id": "analysis-missing", "p": "analysis", "g": "Data analysis", "module": "Analytical thinking", "title": "Missing values and duplicates", "level": "Intermediate", "tags": ["Keep a silent timer separate from a zero-second session", "Analytical thinking"], "prerequisites": "Dictionaries, filters and means", "related": ["analysis-schema", "analysis-grain"], "sources": {"The Government Data Quality Framework - GOV.UK": "https://www.gov.uk/government/publications/the-government-data-quality-framework/the-government-data-quality-framework", "Working with missing data — pandas 3.1.2 documentation": "https://pandas.pydata.org/docs/user_guide/missing_data.html", "pandas.DataFrame.drop_duplicates — pandas 3.1.2 documentation": "https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.drop_duplicates.html"}, "date": "2027-01-01", "project": true}

## Keep a silent timer separate from a zero-second session

A learner reports opening a lesson on Thursday. The client confirms a session but sends no elapsed time. The Friday dashboard shows the learner spent zero seconds studying. Someone replaced every blank with zero while removing duplicate records. Two independent decisions have been hidden in a single cleanup step.

A missing value is a measurement we lack. Zero seconds is an observed duration. A duplicate delivery repeats evidence of the same event, whereas a second opening may represent genuine work. Determine identity before deciding which values are usable. Removing every row with repeated durations would erase unrelated sessions that happened to last five minutes.

## Record one reason per excluded delivery

Use the event ID as the retry key. Compare the entire payload on repeat. Discard an identical retry from the working count while keeping an audit entry. Stop if two payloads disagree and there is no sequence number or correction policy. Otherwise the answer depends on which file arrived first.

Next isolate unknown durations. For a mean among measured sessions divide by the count of usable measurements. To estimate an average across all openings you need assumptions about the missing and invalid sessions. Name them explicitly. The branches in the diagram track a retry, a timing failure and a measured zero through different paths.

```dot
"Incoming row" -> "Check identity" [label="eid"]
"Check identity" -> "Retry ledger" [label="same E01"]
"Check identity" -> "Read timer" [label="new event"]
"Read timer" -> "Unknown" [label="E10 null"]
"Read timer" -> "Measured" [label="zero allowed"]
```

## Worked example

Week two has six study attempts. Five measured values sum to 2,281 seconds. The observed mean is 456.2 seconds. Filling E10 with zero enlarges the denominator to six while leaving the total unchanged. The mean falls to about 380.17 seconds without any new evidence.

The impact on active learners is different. L4 owns E10 and has no other qualifying week-two event. If that session lasted 299 seconds, four people qualified. If it lasted 300 seconds, five qualified. Those are conditional scenarios, assuming all other accepted measurements and the known relationships are correct.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-missing` and add `study.py`, `clean.py` from `course/examples/_shared`. No third-party packages are needed. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
observed 456.2 filled 380.17
[('E01', 'duplicate'), ('E10', 'missing'), ('E16', 'range'), ('E19', 'other'), ('E20', 'orphan')]
None 16 ['L1', 'L2', 'L3', 'L5']
0 17 ['L1', 'L2', 'L3', 'L5']
299 17 ['L1', 'L2', 'L3', 'L5']
300 17 ['L1', 'L2', 'L3', 'L4', 'L5']
conflicting E01
```

## Reading the result

The first two scenarios produce the same active list but different numbers of valid records. A dashboard that checks only the active total would miss this distinction. The final input deliberately repeats E01 with a changed duration. Keep the original messages, request a correction history and rerun with an agreed precedence rule.

The in-memory identity map needs space proportional to distinct events. A durable key table can cover retries across batches. Keep its retention longer than the producer's replay window or an old retry can be counted again.

## Interview questions

### Why keep two observations equal to 300?

E02 and E09 refer to different sessions. If the producer regenerates IDs on every retry, first repair its idempotency contract or obtain a reliable composite key.

### When could zero be a reasonable replacement?

Only if the producer confirms the omitted field represents a measured zero in that version. Retain an indicator so the conversion is reversible when the definition changes.

### Can you correct the mean using only the observed sessions?

A complete-case mean describes those sessions. If the timer tends to fail on long sessions, exclusion can bias the result downward. Seek an independent clock and compare missingness across devices.

## Revision

Resolve event identity first. Preserve observed zeros. Explain the denominator and vary unknown values around the decision threshold.
