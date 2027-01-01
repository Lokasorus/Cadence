{"id": "analysis-pipeline", "p": "analysis", "g": "Data analysis", "module": "Analytics portfolio", "title": "Build a reproducible extract and transform pipeline", "level": "Intermediate", "tags": ["Keep the last trusted extract when a new run fails", "Analytics portfolio"], "prerequisites": "Python files, JSON and the audit contract", "related": ["analysis-brief", "analysis-clean-report"], "sources": {"os — Miscellaneous operating system interfaces — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/os.html#os.replace", "pathlib — Object-oriented filesystem paths — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/pathlib.html", "json — JSON encoder and decoder — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/json.html", "The Government Data Quality Framework - GOV.UK": "https://www.gov.uk/government/publications/the-government-data-quality-framework/the-government-data-quality-framework"}, "date": "2027-01-01", "project": true}

## Keep the last trusted extract when a new run fails

A reviewer runs a portfolio script twice. The second run appends another sixteen rows to the previous output, and a chart doubles its study time. The input never changed. A reproducible pipeline should be able to process the same snapshot again and produce the same business values, with enough evidence to explain which version was used.

Extraction copies the source into a stable snapshot. Transformation validates and derives the analysis rows. Publication makes a completed version available to readers. Separate these steps so a transformation failure cannot silently replace a trusted result. The example uses local directories, a single writer and a small pointer file containing the current version name.

## Define the publication boundary

Create a new directory for each run and refuse to reuse an existing directory. Write raw.json before cleaning and read that frozen file back. The cleaner compares payloads, checks session relationships, preserves exceptions and derives UTC week numbers. Validate counts and seconds against independent controls for this teaching extract. Write clean.json and verify that decoding it reproduces the expected structure.

Only then replace current.txt with a prepared file in the same directory. Readers resolve the pointer once and use that version throughout a report. Older directories remain available for a rollback. The diagram shows why the broken third attempt leaves the second result visible.

```dot
"v1 accepted" -> "v2 accepted" [label="same business rows"]
"v2 accepted" -> "Current v2" [label="replace pointer"]
"v3 incomplete" -> "Quarantine v3" [label="control failed"]
"Current v2" -> "Read v2" [label="unchanged"]
```

## Worked example

Run v1 on twenty-one deliveries. The cleaner produces sixteen events and five exceptions. Run v2 from a fresh copy of the same fixture. Its version field changes but its activity rows and exception list must equal v1. The published reader should see sixteen observations, never thirty-two.

For v3 remove the first accepted E02 delivery. There is no matching retry for it. Input count becomes twenty, accepted count fifteen and measured seconds 6,490. The control comparison fails. Inspect v3/raw.json to reproduce the error and confirm current.txt still contains v2.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-pipeline` and add `study.py`, `clean.py`, `pipeline.py` from `course/examples/_shared`. Use a fresh directory with no runs subdirectory. No packages are required. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
v2 [21, 16, 6790]
hold control mismatch
version protected
```

## Reading the result

Inspect the runs folder before discarding the temporary lab. The pointer replacement isolates a completed version under normal local filesystem semantics. It does not guarantee that every file has reached durable storage after a power failure. It also does not coordinate two simultaneous publishers. Use appropriate locking, transactional metadata or version-aware storage if writers can overlap.

For a larger pipeline record the transformation revision and source manifest beside the output. Avoid keeping personal raw records indefinitely. These synthetic snapshots are safe for local teaching and intentionally small.

## Interview questions

### How can reruns be reproducible when version names differ?

Compare canonical business fields and separately retain provenance. A version change should not create extra activity rows.

### What if validation fails after raw data is saved?

Retain the failed version for investigation under a retention policy. Keep the last trusted pointer and expose the stale status to consumers.

### How would you roll back an accepted but incorrect transformation?

Verify the prior bundle, publish its pointer under the same coordination rules and rebuild dependent reports. Capture the faulty version and add a regression case before retrying.

## Revision

Freeze source files. Derive into a fresh version. Validate before switching readers. Prove a failed publication preserves the previous result.
