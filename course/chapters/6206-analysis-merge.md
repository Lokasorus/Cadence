{"id": "analysis-merge", "p": "analysis", "g": "Data analysis", "module": "Python for analysts", "title": "Merge cardinality and validation", "level": "Intermediate", "tags": ["Make a many-to-one enrichment fail loudly", "Python for analysts"], "prerequisites": "DataFrame keys and SQL join cardinality", "related": ["analysis-indexing", "analysis-joins"], "sources": {"pandas.merge — pandas 3.1.2 documentation": "https://pandas.pydata.org/docs/reference/api/pandas.merge.html", "Merge, join, concatenate and compare — pandas 3.1.2 documentation": "https://pandas.pydata.org/docs/user_guide/merging.html", "pandas.DataFrame.duplicated — pandas 3.1.2 documentation": "https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.duplicated.html"}, "date": "2027-01-01", "project": true}

## Make a many-to-one enrichment fail loudly

The activity file has sixteen observations. A merge with signup devices produces twenty. One learner was exported twice in the registration table. A later group-by still reports three active learners in week one because the duplicates have the same learner ID. Duration totals and device shares are now wrong. Waiting for the final KPI to expose the problem is unreliable.

Cardinality describes how many records on one side of a join may match the other side. In this exercise several events may belong to a single learner. Each event should match exactly one registration. Pandas can validate the uniqueness side of that relationship during a merge. It also supplies an indicator showing whether a row matched.

## Check uniqueness and coverage separately

Use a left merge to preserve every activity record. Set validate to many_to_one because the registration key must be unique while the activity key can repeat. Enable indicator so unmatched rows survive with a visible label. A missing learner can satisfy uniqueness perfectly. That is why a second check must inspect coverage after the operation.

The diagram splits two failure paths. Duplicate metadata breaks the promised relationship before aggregation. Missing metadata leaves the row count intact and needs its own diagnostic.

```dot
"16 activity rows" -> "Check right keys" [label="uid"]
"Check right keys" -> "MergeError" [label="duplicate L1"]
"Check right keys" -> "Left merge" [label="unique"]
"Left merge" -> "Review L6" [label="left only"]
"Left merge" -> "Publish" [label="all matched"]
```

## Worked example

L1 contributes four observations totaling 1,680 seconds. Introduce a second copy of L1 in the registration table. An unchecked join pairs each of the four observations twice. The output now has twenty rows and 8,470 seconds. The validated merge raises an exception before the incorrect totals can enter the report.

Restore the key, then delete L6 from the registration file. The two events E14 and E17 still appear in a left join, but their device field is missing. Their combined duration is 1,150 seconds. An inner join would reduce the measured total to 5,640 seconds while hiding the unmatched identifiers.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-merge` and add `study.py`, `clean.py` from `course/examples/_shared`. Use a fresh Python 3.12 environment. Install `python -m pip install pandas==3.1.2 numpy==2.5.4`. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
accepted 16 6790
unchecked 20 8470
duplicate dimension
coverage ['E14', 'E17']
coverage missing key
```

## Reading the result

The test rejects null keys before merging. Pandas can match null keys to other null keys, a difference from an ordinary SQL equality join. A successful indicator on such a match would give false confidence. Also test whether the retrieved device belongs to the expected vocabulary if that field is required.

When a dimension intentionally keeps history, repeated learner IDs can be valid. Define a version or an effective interval and validate exactly one applicable match for each event. Arbitrarily keeping the first record can assign future information to past activity.

## Interview questions

### Why does many_to_one allow repeated activity keys?

The relationship is defined on uid. Several events per learner are expected. Validate eid independently when enforcing one record per event.

### Does indicator catch duplicate registration rows?

Both copies can match and appear as both. Use cardinality validation to catch duplication and the indicator to catch absence.

### What if unmatched registrations arrive a day late?

Preserve the event and its unresolved status. Choose a documented retry window, refresh the affected partitions and compare the corrected counts with the previous release.

## Revision

Declare the join key and its multiplicity. Reject missing keys, inspect unmatched IDs and reconcile additive quantities after enrichment.
