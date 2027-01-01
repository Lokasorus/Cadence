{"id": "analysis-indexing", "p": "analysis", "g": "Data analysis", "module": "Python for analysts", "title": "Pandas indexing and data types", "level": "Intermediate", "tags": ["Update the intended event after a sort", "Python for analysts"], "prerequisites": "Python slicing and typed tables", "related": ["analysis-files", "analysis-numpy"], "sources": {"Indexing and selecting data — pandas 3.1.2 documentation": "https://pandas.pydata.org/docs/user_guide/indexing.html", "Nullable integer data type — pandas 3.1.2 documentation": "https://pandas.pydata.org/docs/user_guide/integer_na.html", "pandas.to_datetime — pandas 3.1.2 documentation": "https://pandas.pydata.org/docs/reference/api/pandas.to_datetime.html"}, "date": "2027-01-01", "project": true}

## Update the intended event after a sort

An analyst marks the first observation for manual review. A colleague sorts the table by duration, reruns the same instruction and flags a different event. The code assumed that the first row meant E01. A row's position depends on its current order. Its identity needs a stable label.

A pandas DataFrame has labeled rows and columns. The index holds row labels. A default integer index can look like position numbers even after sorting moves labels away from those positions. The loc accessor selects labels or aligned Boolean masks. The iloc accessor selects integer positions. The two can happen to agree in a freshly loaded table and diverge as soon as the order changes.

## Choose an index for the question

The cleaned study table contains one row per event. Before setting eid as the index, confirm the key is present and unique. The raw delivery file intentionally repeats E01, so the same assumption would fail there. Use a string type for identifiers, a nullable integer type for durations and an aware timestamp for the opening. These choices keep identity, arithmetic and time operations distinct.

The diagram shows two selections on the sorted frame. Selecting by position is the right operation for finding the longest event. Selecting by ID is the right operation for correcting a particular record.

```dot
"Event table" -> "Descending seconds" [label="sort"]
"Descending seconds" -> "E05 at 900" [label="iloc first"]
"Descending seconds" -> "E01 at 600" [label="loc by ID"]
"E01 at 600" -> "Review flag" [label="single assignment"]
```

## Worked example

Before sorting, E01 appears first with 600 seconds. After sorting the largest value is E05 at 900. The selection `ordered.iloc[0]` now refers to E05. The lookup `ordered.loc["E01","seconds"]` still returns 600. A stable sort preserves the relative order of equal durations, but it cannot turn a positional selection into an identity lookup.

Build a Boolean mask for exactly 300 seconds. The matching IDs are E02 and E09. Use a single loc assignment to set their review flag. A chained selection may operate on a temporary object and fail to update the intended frame.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-indexing` and add `study.py`, `clean.py` from `course/examples/_shared`. Use a fresh Python 3.12 environment. Install `python -m pip install pandas==3.1.2 numpy==2.5.4`. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
first E05 E01 600
flagged ['E02', 'E09']
E10 excluded, inspect exceptions
```

## Reading the result

The review mask was built before reordering. Its index carries the event labels, so loc aligns it to the sorted rows. Converting the mask to an unlabeled array would make it positional and could flag the wrong IDs. Verify the selected identities after any transformation.

Notice also that a label slice with present endpoints on this sorted identifier index includes its stop label. A positional slice excludes its stop. Do not translate between them by copying the same written endpoints.

## Interview questions

### When is iloc preferable?

Use it to sample the first or last records in a defined order. For a named correction, use a validated key and label lookup.

### Can a DataFrame have duplicate labels?

Yes. Selecting a duplicated label can return several rows. If retries must remain, add a delivery sequence or use a multi-column key.

### How would you debug an update that silently targeted other rows?

Check index uniqueness and the mask's labels before and after sorting. Compare the actual changed ID set with the requested one and avoid chained assignment.

## Revision

Separate label from position. Validate keys and dtypes. Preserve mask alignment and assert exactly which rows changed.
