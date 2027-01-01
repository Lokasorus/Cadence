{"id": "analysis-clean-report", "p": "analysis", "g": "Data analysis", "module": "Python for analysts", "title": "Build an automated data cleaning report", "level": "Advanced", "tags": ["Generate an exception ledger and a report that can be rerun", "Python for analysts"], "prerequisites": "Pandas masks, joins and file round trips", "related": ["analysis-merge", "analysis-resample", "analysis-weekly-query"], "sources": {"pandas.merge — pandas 3.1.2 documentation": "https://pandas.pydata.org/docs/reference/api/pandas.merge.html", "pandas.DataFrame.duplicated — pandas 3.1.2 documentation": "https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.duplicated.html", "pandas.testing.assert_frame_equal — pandas 3.1.2 documentation": "https://pandas.pydata.org/docs/reference/api/pandas.testing.assert_frame_equal.html", "Working with missing data — pandas 3.1.2 documentation": "https://pandas.pydata.org/docs/user_guide/missing_data.html"}, "date": "2027-01-01", "project": true}

## Generate an exception ledger and a report that can be rerun

A weekly analyst manually drops a retry, blanks out an impossible timer and emails a total. The next analyst sees sixteen accepted events but cannot explain the five missing records. The team needs a repeatable transformation that identifies every rejected delivery, checks the result against known controls and stops before replacing a trusted report if the input is ambiguous.

Design the report as a function of three tables. Deliveries describe observations, sessions establish ownership and start time, and registrations establish the expected learner keys. An ordered exception policy assigns one reason per excluded row. The policy matters when an observation has multiple defects. A repeated copy should be logged as a retry even if the original record also fails another check.

## Preserve evidence before filtering

Add a delivery position for tracing this snapshot. Compare distinct payloads by event identifier and reject conflicting versions. Mark exact retries in delivery order. Perform a validated left join to the session register. Keep unmatched deliveries long enough to diagnose them. Assign a reason only while the current status is accepted, so a later rule cannot erase an earlier decision.

The diagram follows the retained and rejected rows into separate outputs. The weekly report depends only on accepted rows. The release check also inspects the exception counts and the original delivery count. This lab holds the fixture schema and UTC extract boundaries fixed.

```dot
"21 deliveries" -> "Identity and joins" [label="preserve positions"]
"Identity and joins" -> "5 exceptions" [label="ordered rules"]
"Identity and joins" -> "16 measured" [label="valid"]
"16 measured" -> "Weekly report" [label="group"]
"5 exceptions" -> "Release check" [label="audit"]
"Weekly report" -> "Release check" [label="reconcile"]
```

## Worked example

The first E01 is accepted and its retry at position 19 is excluded. E10 has an unknown duration, E16 exceeds the limit, E19 is a different event type and E20 has no session. Each contributes exactly one ledger row. Subtracting five exceptions from twenty-one leaves sixteen.

In week three the accepted values 240, 500, 420, 650 and 299 sum to 2,109 seconds. Three meet the threshold but two belong to L6. The unique count is two. Verify both the total and the people count. A repeated event could otherwise escape a distinct-only check.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-clean-report` and add `study.py`, `clean.py` from `course/examples/_shared`. Use a fresh Python 3.12 environment. Install `python -m pip install pandas==3.1.2 numpy==2.5.4`. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
[[6, 2400, 3], [5, 2281, 4], [5, 2109, 2]]
[10, 16, 19, 20, 21]
hold ambiguous event key
```

## Reading the result

Inspect `weekly.csv` and `issues.csv`. A clean rerun produces the same grouped values. A conflicting copy of E01 stops analysis before any new files are written. The test covers validation failure. It does not simulate a crash between writes. For a production workflow write a versioned bundle, verify both files and switch the published pointer only when both are ready.

The stakeholder conclusion is limited. Observed activity fell from four to two learners. A measurement exception exists in each of the two weeks. Investigate coverage and client behavior before attributing the movement to a product change.

## Interview questions

### Why track position when eid already exists?

A retry shares its original event identifier. The delivery position identifies the excluded copy in this frozen extract. A recurring feed should issue stable delivery keys.

### How do you prevent double-counting defects?

Give each row one primary reason under an explicit ordering. If all causes matter, store separate diagnostic flags without summing them as excluded rows.

### How would you reconcile a new period without hardcoded expected totals?

Compare against independently recorded delivery counts, key coverage, a separate SQL implementation and valid ranges. Preserve fixture tests as regressions while treating operational thresholds as reviewed configuration.

## Revision

Freeze inputs. Preserve row identity. Apply ordered rules, compare separate implementations and hold publication on ambiguity.
