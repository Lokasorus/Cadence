{"id": "analysis-files", "p": "analysis", "g": "Data analysis", "module": "Python for analysts", "title": "Loading CSV JSON and Parquet", "level": "Intermediate", "tags": ["Preserve a missing timer across three file formats", "Python for analysts"], "prerequisites": "Python files and typed records", "related": ["analysis-imports", "analysis-notebook"], "sources": {"pandas.read_csv — pandas 3.1.2 documentation": "https://pandas.pydata.org/docs/reference/api/pandas.read_csv.html", "pandas.read_json — pandas 3.1.2 documentation": "https://pandas.pydata.org/docs/reference/api/pandas.read_json.html", "pandas.read_parquet — pandas 3.1.2 documentation": "https://pandas.pydata.org/docs/reference/api/pandas.read_parquet.html", "pandas.testing.assert_frame_equal — pandas 3.1.2 documentation": "https://pandas.pydata.org/docs/reference/api/pandas.testing.assert_frame_equal.html"}, "date": "2027-01-01", "project": true}

## Preserve a missing timer across three file formats

A nightly job exports activity for a spreadsheet, a service and an analytical store. The three consumers expect CSV, newline-delimited JSON and Parquet respectively. An analyst opens each file and sees roughly the same values. A check then fails because a missing duration became a floating-point marker and an event key lost its leading zeros.

A file format controls how values are represented. A schema decides how the reader interprets them. CSV stores delimited text and needs external rules for types and missing tokens. JSON records represent numbers, strings and explicit nulls, yet a reader can infer different column types from them. Parquet stores columns with schema information and supports reading selected columns.

## Test the raw deliveries

Use the raw twenty-one deliveries, including the retry and the missing timer. Define eid, sid and kind as strings and seconds as nullable integer. CSV uses the explicit token MISSING in this example. Reserve that token in the duration column and disable broad default missing-text recognition. JSON uses one complete object per line so a consumer can process records individually.

The diagram sends one typed table through three writers. Compare all reopened tables with their source, including column order, types, missing positions and row multiplicity. This lab preserves delivery order. A distributed pipeline may need a stable delivery identifier before comparison.

```dot
"Typed deliveries" -> "CSV" [label="MISSING token"]
"Typed deliveries" -> "JSON lines" [label="null"]
"Typed deliveries" -> "Parquet" [label="nullable column"]
"CSV" -> "Equality check" [label="schema"]
"JSON lines" -> "Equality check" [label="cast"]
"Parquet" -> "Equality check" [label="read"]
```

## Worked example

Delivery ten contains E10, S10, study and an unknown duration. CSV writes MISSING in the last field. JSON writes null. The Parquet reader should restore a missing integer position. After reading each file, count 21 rows, 20 measured seconds fields and 20 distinct event IDs.

Now replace an identifier with the text 0007 in an isolated example. A numeric inference can turn it into the number seven. Later converting that number to a string yields a single character. Specify text at read time to retain the original key.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-files` and add `study.py` from `course/examples/_shared`. Use a fresh Python 3.12 environment. Install `python -m pip install pandas==3.1.2 numpy==2.5.4 pyarrow==27.0.0`. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
csv 21 20 20
json 21 20 20
parquet 21 20 20
inferred 7 declared 0007
```

## Reading the result

Open the two text files in an editor and inspect the tenth record. Parquet is binary. Read its key column through the library rather than interpreting bytes manually. Remove the three exported files with the lab copy after review.

For tiny files, metadata overhead can dominate storage. For larger workloads choose a format based on the consumer, expected column selection and schema evolution. A successful round trip proves representation for this fixture. It does not remove the duplicate or establish a trustworthy analysis table.

## Interview questions

### Why use index=False when writing?

The generated row index has no business identity. If a sequence number is meaningful, save it as an explicit named field instead.

### Can the text MISSING always represent null?

Only if the contract reserves it in the relevant column. A legitimate title could contain that word. Restrict parsing to the field with that convention.

### Why compare dtypes after loading?

A value-only comparison may miss the loss of nullable integer behavior. Check both type and values, then exercise a downstream operation such as a threshold filter on an unknown duration.

## Revision

Declare types and null conventions. Preserve keys at ingestion. Compare round trips at delivery grain and use column selection where useful.
