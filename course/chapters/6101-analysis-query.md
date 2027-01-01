{"id": "analysis-query", "p": "analysis", "g": "Data analysis", "module": "SQL for analysts", "title": "Query order and filtering", "level": "Beginner", "tags": ["Find repeated study without counting short openings", "SQL for analysts"], "prerequisites": "Rows, columns and event identifiers", "related": ["analysis-grain", "analysis-workbook"], "sources": {"SELECT": "https://www.sqlite.org/lang_select.html", "SQL Language Expressions": "https://www.sqlite.org/lang_expr.html", "sqlite3 — DB-API 2.0 interface for SQLite databases — Python 3.12.16 documenta": "https://docs.python.org/3.12/library/sqlite3.html", "STRICT Tables": "https://www.sqlite.org/stricttables.html"}, "date": "2027-01-01", "project": true}

## Find repeated study without counting short openings

The study team asks for learners who completed at least two five-minute study events during the first week. A quick query adds seconds by learner and compares the total with 600. A single 900-second event qualifies under that rule. The team cares about returning to study, so it needs a count of individually qualifying events instead.

SQL describes a result. For reasoning about this query, imagine the database first forming the input rows from FROM, testing each with WHERE, grouping survivors by learner and testing entire groups with HAVING. The result columns describe what to return. ORDER BY then supplies a reproducible presentation order. An optimizer may physically perform operations differently while preserving these semantics.

## Give each condition a home

The accepted activity table has one row per study event. Its seconds have already passed the zero to 7,200 range check. A week is numbered from Monday May 4 UTC. Use WHERE for the chosen week and each event's minimum duration. Use GROUP BY to switch the grain to one row per learner. At this point COUNT measures the qualifying events in that group, making HAVING the natural place to enforce the minimum count.

The diagram follows the first week. Six accepted rows become four qualifying observations, three learner groups and finally one returned learner. The count at each stage helps locate an overly restrictive predicate.

```dot
"16 accepted" -> "6 in week one" [label="week"]
"6 in week one" -> "4 qualifying" [label="duration"]
"4 qualifying" -> "3 learners" [label="group"]
"3 learners" -> "L1" [label="at least two"]
```

## Worked example

L1 has 600 and 300 seconds. Both pass, so its group has count two and sum 900. L2 has 420 and 60. Removing the short event leaves one qualifying row. L3 has only 120 and vanishes before grouping. L4 contributes one 900-second observation. Only L1 meets the count requirement.

The tempting sum test returns L1 and L4. It awards the same status to two different behaviors. If the product question later changes to ten total minutes regardless of session length, the sum test may be exactly right. Specify the metric before optimizing the query.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-query` and add `study.py`, `clean.py`, `warehouse.py` from `course/examples/_shared`. Use SQLite 3.37 or newer via Python's sqlite3 module. The examples were checked with SQLite 3.45.3. The database lives only in memory. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
1 [('L1', 2, 900)]
2 [('L5', 2, 1020)]
3 [('L6', 2, 1150)]
total-only rule [('L1',), ('L4',)]
```

## Reading the result

The bound parameters let the same statement answer multiple weeks. At 301 seconds L1 loses its exactly five-minute event, and the first week has no qualifying repeat learner. Empty output here means no group met the conditions. It does not guarantee coverage of every expected session.

Avoid selecting an ungrouped event ID next to COUNT. A learner can have several IDs. SQLite permits certain bare columns in aggregate queries, but a reported identifier might not represent the event you intended. Return a separate detail query with explicit ordering if a reviewer needs the underlying rows.

## Interview questions

### Why can't COUNT appear directly in this WHERE clause?

WHERE examines individual input rows before grouped counts exist. For a threshold on the group, use HAVING or filter a grouped subquery from outside.

### Why order by uid after focused?

L1 and L4 can tie at 900 seconds. A second key makes the presentation reproducible. A requirement to include all ties at a cutoff needs an explicit ranking policy.

### Does this establish that learners returned on different days?

L1 studied twice on the same day. For distinct study days, count distinct UTC dates after applying the event filter and revisit the choice of reporting clock.

## Revision

Separate row and group conditions. State the unit of repetition. Bind values and use stable ordering. Test the exact minimum and a single long event.
