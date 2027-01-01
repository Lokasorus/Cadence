{"id": "analysis-reconcile", "p": "analysis", "g": "Data analysis", "module": "Analytical thinking", "title": "Data quality checks and reconciliation", "level": "Intermediate", "tags": ["Prove where every delivery and second went", "Analytical thinking"], "prerequisites": "Integer sums, primary keys and joins", "related": ["analysis-windows", "analysis-missing", "analysis-grain"], "sources": {"The Government Data Quality Framework - GOV.UK": "https://www.gov.uk/government/publications/the-government-data-quality-framework/the-government-data-quality-framework", "The AQuA Book - GOV.UK": "https://www.gov.uk/government/publications/the-aqua-book-guidance-on-producing-quality-analysis-for-government", "Model for Tabular Data and Metadata on the Web": "https://www.w3.org/TR/tabular-data-model/"}, "date": "2027-01-01", "project": true}

## Prove where every delivery and second went

A cleaner returns sixteen rows from a file of twenty-one. An analyst checks that the job exited successfully and loads the output. The report still might have lost a legitimate row and kept a duplicate. A successful job says its instructions ran. Reconciliation tests whether the result agrees with independently defined controls.

A control total is a known quantity measured at a boundary. Use several controls with different failure modes. A count detects disappearance. A sum catches changes to a measured amount. A key comparison detects substitutions that preserve both. A relationship check catches a correct amount assigned to the wrong learner. Keep an exception ledger that explains every difference.

## Reconcile at the input grain

The raw table is one row per delivery. A duplicate has the same event ID as a kept row. Joining a reason list to all deliveries by that ID would mark both copies and overstate exclusions. Match by occurrence with an extract position, or use a multiset that records how many times a key appears. The program below uses positions to build an independent control for this frozen file.

The diagram accounts for non-null seconds as delivered. That quantity is useful for balancing the file. It includes retries and broken timers and must never be reported as time spent studying.

```dot
"21 deliveries" -> "16 accepted" [label="6790 s"]
"21 deliveries" -> "5 exceptions" [label="87500 known s"]
"16 accepted" -> "94290 known s" [label="add"]
"5 exceptions" -> "94290 known s" [label="one null"]
```

## Worked example

Number the rows from one. Exclude positions 10, 16, 19, 20 and 21. Their known durations are 86,400 for the broken timer, 600 for the retry, zero for an opening and 500 for the orphan. The remaining exception has an unknown duration. The known excluded total is 87,500 seconds. Subtract it from 94,290 to get 6,790.

Now replace E09 with a second copy of E02. Each duration is 300 seconds. Row count and total remain identical. The missing E09 belonged to L5 in week two. L5 also studied on May 15, so even the active total can remain unchanged. Compare individual records against the original extract.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-reconcile` and add `study.py`, `clean.py` from `course/examples/_shared`. No third-party packages are needed. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
21 94290 87500 6790
corrupt totals 16 6790
event mismatch
```

## Reading the result

The injected failure passes two controls before failing the payload comparison. Because position numbers come from a manually reviewed snapshot, the check is sensitive to reordering. For recurring feeds capture stable batch and delivery keys, record the producer's count before transport and reconcile independently per partition. Use explicit exceptions in a production gate where Python assertions might be disabled.

If the producer never recorded an event, all downstream controls can agree. Compare to a second source such as a session register and investigate openings without evidence before claiming full capture.

## Interview questions

### Why count the null separately?

Summing known values cannot distinguish a missing duration from a measured zero. Keep a null control by partition to detect deterioration.

### Can matching grand totals validate a join?

Opposite errors can cancel. Compare the source keys, ownership and values at the intended grain before rolling up by week.

### What should happen on a failed check during refresh?

Hold the affected partition, keep the last trusted output with its timestamp and publish the discrepant keys to the responsible team. Recompute after correction and rerun every control.

## Revision

Balance deliveries and known durations. Retain missing counts. Check key multiplicity and ownership. Rehearse an error that totals cannot detect.
