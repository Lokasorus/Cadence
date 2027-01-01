{"id": "analysis-cte", "p": "analysis", "g": "Data analysis", "module": "SQL for analysts", "title": "CTEs and staged transformations", "level": "Intermediate", "tags": ["Build an auditable path from deliveries to weekly counts", "SQL for analysts"], "prerequisites": "GROUP BY, joins and weekly activity", "related": ["analysis-joins", "analysis-query", "analysis-aggregate"], "sources": {"The WITH Clause": "https://www.sqlite.org/lang_with.html", "SELECT": "https://www.sqlite.org/lang_select.html", "Built-in Aggregate Functions": "https://www.sqlite.org/lang_aggfunc.html"}, "date": "2027-01-01", "project": true}

## Build an auditable path from deliveries to weekly counts

An analyst inherits a query containing several nested SELECT expressions. It returns plausible active counts, but no one can explain why there are exactly sixteen measured events. When a retry arrives twice, fixing the outer count leaves the duration measure wrong. The analyst needs to inspect the rows at each transformation.

A common table expression, or CTE, names a query inside a statement. Later stages can refer to the named result as a table. Choose names that describe what one row represents. CTEs exist only during their statement. They can make a transformation easier to inspect without promising that the engine physically stores every intermediate result.

## Separate identity, measurement and reporting

The raw delivery table deliberately permits repeated IDs. First check whether a repeated ID has conflicting payloads. The supplied query projects all four fields with DISTINCT. This removes identical messages. It would leave two different versions of an event intact, so the runner explicitly stops when that intermediate result still has multiple rows for a key.

Next join sessions to recover learner and start time, reject missing or invalid timers and remove openings. Derive the week by subtracting the May 4 UTC boundary in elapsed days and dividing by seven. The fixture guarantees all session start instants fall within the three covered weeks. The diagram names the grain after each change.

```dot
"21 deliveries" -> "20 payloads" [label="collapse retries"]
"20 payloads" -> "16 measured" [label="join and validate"]
"16 measured" -> "9 learner weeks" [label="qualify and group"]
"9 learner weeks" -> "3 weekly rows" [label="count"]
```

## Worked example

Trace E01. Its two copies collapse to one 600-second observation. E19 is also associated with S01 but represents an opening, so it disappears in the measurement stage. E20 has no matching session and disappears at the join. E10 and E16 fail the duration rule.

L1 contributes two measured qualifying events in week one. The learner-week stage sums them to 900 seconds and creates one record. The final count sees three people for that week. Summing qualifying seconds at the same stage preserves 2,220 seconds.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-cte` and add `study.py`, `clean.py`, `warehouse.py` from `course/examples/_shared`. Use SQLite 3.37 or newer via Python's sqlite3 module. The examples were checked with SQLite 3.45.3. The database lives only in memory. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
payloads 20
measured 16
per_person 9
[(1, 3, 2220), (2, 4, 2281), (3, 2, 1570)]
resolve [('E01',)]
```

## Reading the result

The runner replaces only the final projection to inspect each named stage. That string split relies on this exact lab query. In a recurring pipeline use explicit views or versioned transformation files and run checks against one consistent snapshot.

DISTINCT may need temporary storage. A unique event store with a validated retry protocol can avoid repeatedly scanning delivery history. Keep the raw ledger for diagnosing discarded observations and late corrections.

## Interview questions

### Why remove duplicates before aggregation?

Once copies contribute to a sum their identity is lost. A downstream distinct learner count may hide that inflation. Keep the event key through validation.

### Can a CTE guarantee faster execution?

SQLite may inline or materialize intermediate results. Inspect the plan and compare representative runs. Prefer clear stages first.

### What if two versions of E01 differ legitimately?

Add a reliable version or correction sequence and choose the latest valid revision under an explicit cutoff. Without ordering evidence, flag the ambiguity and retain both messages.

## Revision

Name each grain. Check conflicting payloads before grouping. Inspect stage counts and reconcile the final measures with the accepted table.
