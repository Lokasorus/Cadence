{"id": "analysis-aggregate", "p": "analysis", "g": "Data analysis", "module": "SQL for analysts", "title": "Safe aggregation and distinct counts", "level": "Beginner", "tags": ["Reproduce weekly active learners in SQL", "SQL for analysts"], "prerequisites": "SELECT, GROUP BY and event identity", "related": ["analysis-query", "analysis-arrays", "analysis-audit"], "sources": {"Built-in Aggregate Functions": "https://www.sqlite.org/lang_aggfunc.html", "SELECT": "https://www.sqlite.org/lang_select.html", "SQL Language Expressions": "https://www.sqlite.org/lang_expr.html"}, "date": "2027-01-01", "project": true}

## Reproduce weekly active learners in SQL

The spreadsheet reports three active learners in the first week. A SQL query returns four. The analyst used COUNT on the learner column after filtering to qualifying events. A non-null learner ID appears on every accepted row. Counting occurrences of that field is equivalent to counting events in this table.

An aggregate reduces a collection of rows to a value. COUNT(*) counts rows, COUNT of an expression counts non-null results, and COUNT DISTINCT counts unique non-null results. Those choices have different consequences in a raw delivery table with a missing timer and an accepted activity table with repeated learner IDs.

## Give every measure its own population

The report must show all accepted observations, qualifying observations, unique qualifying learners and qualifying seconds side by side. A WHERE condition on duration removes short observations for every measure, destroying the first count. SQLite's FILTER clause limits the inputs of one aggregate at a time. Keep every week with accepted observations and apply the threshold only to the measures that need it.

The diagram splits the same input into separate calculations. DISTINCT belongs on the learner key for the people measure. Applying it to seconds would lose separate study events with identical durations.

```dot
"Week 1" -> "6 accepted" [label="all rows"]
"Week 1" -> "4 events" [label="300 seconds"]
"4 events" -> "3 people" [label="distinct uid"]
"4 events" -> "2220 seconds" [label="sum"]
```

## Worked example

Week one has qualifying identifiers L1, L1, L2 and L4. The set contains three names, while four events contribute time. The qualifying durations total 2,220 seconds. Week two has five events and four people. Week three has three qualifying events but only two people.

Add the person counts to obtain nine active learner-weeks. Across the whole extract only six distinct people qualified. L1 appears in all three weeks, contributing three learner-weeks and one person to a period-wide audience count. Adding weekly counts answers a different question from deduplicating the entire date range.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-aggregate` and add `study.py`, `clean.py`, `warehouse.py` from `course/examples/_shared`. Use SQLite 3.37 or newer via Python's sqlite3 module. The examples were checked with SQLite 3.45.3. The database lives only in memory. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
[(1, 6, 4, 3, 2220), (2, 5, 5, 4, 2281), (3, 5, 3, 2, 1570)]
learner-weeks 9 people 6
raw (21, 20, 20)
```

## Reading the result

A 901-second cutoff leaves no qualifying observations in any week. COUNT returns zero for an empty aggregate input, while SUM returns null. COALESCE supplies a zero duration here because the input group exists and its accepted measurements are known. A completely absent week produces no row. To display it, start from a calendar.

The two raw counts of twenty are a coincidence. COUNT(seconds) excludes E10's unknown value. COUNT(DISTINCT eid) collapses E01's retry. Matching values are insufficient evidence that two definitions describe the same population.

## Interview questions

### When would COUNT(uid) differ from COUNT(*)?

A missing learner key or an unmatched outer join produces null. Count a required child key when measuring actual matches and count all rows only when that is the desired unit.

### How can a dialect without FILTER express the distinct count?

Use `COUNT(DISTINCT CASE WHEN seconds>=300 THEN uid END)`. The omitted ELSE yields null. A fallback like zero creates a spurious distinct member.

### Can daily active counts reconstruct weekly actives?

Daily counts omit intersections between days. Retain learner-day keys or another mergeable representation with disclosed precision. Sum daily counts only for learner-days.

## Revision

Name each aggregate population. Put DISTINCT on the intended identity. Separate empty groups from missing weeks. Reconcile people and learner-weeks.
