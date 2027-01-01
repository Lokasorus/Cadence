{"id": "analysis-grain", "p": "analysis", "g": "Data analysis", "module": "Analytical thinking", "title": "Table grain and primary keys", "level": "Beginner", "tags": ["Write down what one row means before joining tables", "Analytical thinking"], "prerequisites": "Tables, dictionaries and basic SQL", "related": ["analysis-decision", "analysis-denominators"], "sources": {"CREATE TABLE": "https://www.sqlite.org/lang_createtable.html", "SQLite Foreign Key Support": "https://www.sqlite.org/foreignkeys.html", "SELECT": "https://www.sqlite.org/lang_select.html", "Model for Tabular Data and Metadata on the Web": "https://www.w3.org/TR/tabular-data-model/"}, "date": "2027-01-01", "project": true}

## Write down what one row means before joining tables

An analyst joins the planner's sessions and tasks on learner ID to show study activity beside assigned work. The result contains far more rows than the session extract. The SQL runs successfully and every individual row looks sensible. The problem is the grain, the precise real-world observation represented by one row.

A learner row represents one registered account. A session row represents one opening. A task row represents one assignment. One account can have many of each. A primary key identifies one row at the chosen grain. A foreign key points to a row in another table. Neither property guarantees that joining two different one-to-many relationships through their common parent preserves the original row counts.

## Predict the multiplication

Suppose a learner has s sessions and t tasks. An inner join on their shared learner key matches every session to every task, yielding s times t rows. A learner with no tasks vanishes. This product is useful for a question about all possible pairs. It does not measure how many sessions worked on a particular task because the fixture contains no session-to-task mapping.

The diagram isolates L1's four openings and two assignments. Aggregate each child table to one row per learner first. Join the summaries to the learner table so registered users without one of the child types remain visible.

```dot
"L1" -> "Four sessions"
"L1" -> "Two tasks"
"Four sessions" -> "Eight pairs" [label="raw join"]
"Two tasks" -> "Eight pairs"
"Four sessions" -> "Count 4"
"Two tasks" -> "Count 2"
"Count 4" -> "One learner row"
"Count 2" -> "One learner row"
```

## Worked example

L1 opened S01, S02, S07 and S15. Their tasks T1 and T2 refer to Grid and Flex. S01 joins once to Grid and once to Flex. Repeating for all four sessions gives eight pairs. Counting sessions after the join would double L1's activity. L6 opened two sessions but has no task. An inner join loses both.

The correct output has six rows, one per learner, with totals of eighteen sessions and six tasks. Use a left join from learners and turn a missing child count into zero only because this complete assignment fixture defines absence as no assignments. A missing extract would need separate handling.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-grain` and add `study.py` from `course/examples/_shared`. Use the SQLite engine included with Python. The example was tested on SQLite 3.45.3. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
L1 raw pairs 8
[('L1', 4, 2), ('L2', 4, 1), ('L3', 3, 1), ('L4', 2, 1), ('L5', 3, 1), ('L6', 2, 0)]
SQLITE_CONSTRAINT_PRIMARYKEY
SQLITE_CONSTRAINT_FOREIGNKEY
```

## Reading the result

The code declares non-null keys explicitly and enables foreign key enforcement on this SQLite connection. The duplicate session and unknown owner fail for different reasons. Both failures are valuable diagnostics before analysis. The summary reconciles two independent counts, making row multiplication or unexpected losses visible.

Counting distinct session IDs can repair a count in some joined reports. It cannot decide how to allocate minutes or costs across tasks without a real assignment rule. Preserve the most detailed reliable grain and state any allocation assumption before aggregating.

## Interview questions

### Can uid be the primary key of sessions?

A learner can open many sessions. Use sid for the session identity and uid for its owner. If IDs repeat by source, include the source in a composite key.

### Why can two mistakes cancel in a total?

A join can duplicate one learner and omit another. Compare totals, per-key counts and unmapped populations. One matching grand total is insufficient.

### How would you calculate time per task?

Collect a reliable task reference or explicit time-allocation records at the observation point. Without those, report time and tasks by learner separately. A guessed split needs a clear assumption and sensitivity check.

## Revision

Define the grain of every table. Predict join cardinality. Aggregate independent children before combining. Reconcile both totals and missing keys.
