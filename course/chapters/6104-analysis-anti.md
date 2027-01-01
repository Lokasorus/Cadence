{"id": "analysis-anti", "p": "analysis", "g": "Data analysis", "module": "SQL for analysts", "title": "Anti joins and missing activity", "level": "Intermediate", "tags": ["Find eligible learners with no qualifying event", "SQL for analysts"], "prerequisites": "Subqueries, nulls and learner eligibility", "related": ["analysis-joins", "analysis-denominators"], "sources": {"SQL Language Expressions": "https://www.sqlite.org/lang_expr.html", "SELECT": "https://www.sqlite.org/lang_select.html", "Built-in Aggregate Functions": "https://www.sqlite.org/lang_aggfunc.html"}, "date": "2027-01-01", "project": true}

## Find eligible learners with no qualifying event

The product team asks for a list of learners who did not study in week two. A query returns everyone with an event under 300 seconds. That list misses learners who never opened the app. It can also include a learner who had one short event and a second successful one. The absence of qualifying evidence is a condition on a set of observations.

An anti join keeps a left-side row when no right-side row meets the match conditions. In SQLite write a correlated NOT EXISTS query. For each eligible learner, ask whether any accepted event in the selected week reached the threshold. If such a row exists, the learner is excluded from the review list. Otherwise retain the learner for diagnosis.

## Separate eligibility from evidence

Start with people registered before the next Monday. The signup dates are UTC calendar dates in year-month-day text format, so a strict comparison with the next Monday works. Check activity inside the correlated subquery. Keep the learner ID correlation, the week and the minimum duration together. Dropping the correlation changes the question to whether anyone studied that week.

The diagram follows L4 in week two. A missing timer does not establish what the learner did. Name the output no observed qualifying event. Distinguish an opening with no accepted duration from a learner with no opening at all.

```dot
"Six registrations" -> "Five eligible" [label="before May 18"]
"Five eligible" -> "Four excluded" [label="qualifying match"]
"Five eligible" -> "L4 for review" [label="no match"]
"L4 for review" -> "Timer unknown" [label="S10"]
```

## Worked example

By the end of week two, L1 through L5 are registered. Accepted qualifying events belong to L1, L2, L3 and L5. L4 opened session S10, but E10 has no duration. L6 signed up on May 18 and has no opportunity within the window. Only L4 should appear.

Week three has six eligible learners. L1 and L6 qualify. L2 has an invalid timer, L3 and L5 have short observations and L4 never opens a session. A diagnostic opening count provides useful context without changing the membership rule.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-anti` and add `study.py`, `clean.py`, `warehouse.py` from `course/examples/_shared`. Use SQLite 3.37 or newer via Python's sqlite3 module. The examples were checked with SQLite 3.45.3. The database lives only in memory. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
1 [('L3', 1)]
2 [('L4', 1)]
3 [('L2', 1), ('L3', 1), ('L4', 0), ('L5', 1)]
null comparison (None, 1)
```

## Reading the result

The final probe illustrates three-valued logic. L4 does not equal L1, but comparison with a null is unknown. Consequently NOT IN returns unknown and WHERE would discard the row. NOT EXISTS checks whether a matching row actually survived the predicate. The current activity schema disallows null learner IDs, yet a future union with a less strict source could change that assumption.

For larger datasets an index on learner, week and seconds can help the existence check. Verify the plan. A small list should still be reviewed for missing telemetry before any outreach decision.

## Interview questions

### Why can't a short event establish inactivity?

A second event can qualify. Check the absence of all qualifying rows, then classify short activity separately.

### How would a left join express the same result?

Put the week, learner and duration tests in ON and select rows with a null right-side event key. Moving the duration condition into WHERE eliminates the unmatched rows.

### What changes for established learners only?

Restrict signup dates to before the week starts. This removes partial exposure for new arrivals. State which population changed and recalculate both the count and denominator.

## Revision

Start with eligible learners. Correlate every existence check. Treat missing evidence carefully and test a null-bearing exclusion list.
