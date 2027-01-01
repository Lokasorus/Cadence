{"id": "analysis-power-query", "p": "analysis", "g": "Data analysis", "module": "Business intelligence", "title": "Power Query transformations", "level": "Intermediate", "tags": ["Make a Power Query refresh reject a bad activity extract", "Business intelligence"], "prerequisites": "Explicit CSV types and the Activity fact", "related": ["analysis-star", "analysis-files"], "sources": {"Power Query Text/CSV connector - Power Query | Microsoft Learn": "https://learn.microsoft.com/en-us/power-query/connectors/text-csv", "Table.TransformColumnTypes - PowerQuery M | Microsoft Learn": "https://learn.microsoft.com/en-us/powerquery-m/table-transformcolumntypes", "Csv.Document - PowerQuery M | Microsoft Learn": "https://learn.microsoft.com/en-us/powerquery-m/csv-document", "Table.PromoteHeaders - PowerQuery M | Microsoft Learn": "https://learn.microsoft.com/en-us/powerquery-m/table-promoteheaders", "Parameters - Power Query | Microsoft Learn": "https://learn.microsoft.com/en-us/power-query/power-query-query-parameters", "GitHub - microsoft/powerquery-parser: Development moved to microsoft/powerquer": "https://github.com/microsoft/powerquery-parser"}, "date": "2027-01-01", "project": true}

## Make a Power Query refresh reject a bad activity extract

A report author imports Activity.csv by clicking through a preview. It works until a later file puts a nonnumeric duration near the bottom. The preview looked clean and a replacement step silently converted the bad value to zero. A useful refresh makes type assumptions explicit and rejects a broken measurement before a card displays it.

Power Query is the import and transformation layer. Its M language defines expressions that produce values such as tables. A let expression names intermediate results and in identifies the expression returned to the consumer. A named check matters only if the returned result depends on it. An unused validation step can be skipped.

## Install the query in the editor

Run the Python lab to produce the CSVs. Open Transform data in Power BI Desktop. Use Manage Parameters to add a required Text parameter called ActivityPath containing the absolute path to Activity.csv. Create a blank query named Activity and paste the entire `activity.pq` expression into Advanced Editor. Apply the changes and inspect the column types before connecting it to any dimensions.

The query parses comma-delimited UTF-8 content, promotes column names and converts the date using an explicit culture. It stages duration as a number before checking whole seconds, since converting a fraction straight to an integer could round it. The last expression depends on the invalid-row and uniqueness checks. The diagram follows a refresh through both gates.

```dot
"Activity.csv" -> "Typed rows" [label="parse"]
"Typed rows" -> "Stop" [label="bad seconds"]
"Typed rows" -> "Count distinct IDs" [label="valid domain"]
"Count distinct IDs" -> "Load" [label="unique"]
"Count distinct IDs" -> "Stop" [label="retry"]
```

## Worked example

The baseline file has E02, L1, May 4 and 300 seconds in its second data record. That duration parses as a number, falls within zero to 7,200 and equals its rounded-down value. E18 at 299 also passes the measurement rule even though it will miss the later activity threshold.

In a scratch copy change E02 to 300.5. The measurement gate should stop the refresh. Restore the value and append an identical E02. The key gate should stop this version too. Point the parameter back to the original and verify sixteen records totaling 6,790 seconds. Keep an immutable copy of the rejected file for investigation.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-power-query` and add `study.py`, `clean.py`, `bi.py` from `course/examples/_shared`. No packages are needed. Run this in a fresh lab folder. It writes Activity.csv, Learner.csv and Dates.csv. The Python tests verify the data and expected results independently of the BI software. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
(16, 6790)
duplicate
invalid row
```

## Reading the result

The Python check exercises the same business cases independently. The repository harness also parses the M file with Microsoft's parser. Neither step executes the Power Query data source connector. Verify the refresh and displayed error steps in the desktop editor before depending on the query.

For a large source repeated full-table checks can be expensive. Move constraints to a trusted source when possible, then keep inexpensive totals and a sample of diagnostic evidence at the reporting boundary.

## Interview questions

### Why parameterize the file path?

Environments can locate the same snapshot differently. Changing one parameter is easier to review than editing several import expressions. The refresh identity still needs access to that location.

### Why is an invalid-row table insufficient by itself?

Evaluation can skip unused bindings. Make the returned expression depend on the check or explicitly load a monitored diagnostic output.

### Should every refresh remove duplicates?

Identical delivery retries may be expected upstream. This file promises one accepted event per key, so a duplicate indicates a broken boundary. Stop and investigate before discarding evidence.

## Revision

Declare types and parameters. Validate before narrowing types. Make the result depend on checks and distinguish parsing from live refresh.
