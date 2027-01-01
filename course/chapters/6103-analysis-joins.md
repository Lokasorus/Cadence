{"id": "analysis-joins", "p": "analysis", "g": "Data analysis", "module": "SQL for analysts", "title": "Joins without double counting", "level": "Intermediate", "tags": ["Keep study seconds intact when adding task counts", "SQL for analysts"], "prerequisites": "Foreign keys and grouped totals", "related": ["analysis-aggregate", "analysis-grain"], "sources": {"SELECT": "https://www.sqlite.org/lang_select.html", "Built-in Aggregate Functions": "https://www.sqlite.org/lang_aggfunc.html", "The WITH Clause": "https://www.sqlite.org/lang_with.html", "SQLite Foreign Key Support": "https://www.sqlite.org/foreignkeys.html"}, "date": "2027-01-01", "project": true}

## Keep study seconds intact when adding task counts

A dashboard lists the number of assigned tasks beside each learner's study time. Before the join the activity table holds 6,790 seconds. After adding the task table the total becomes 8,470 seconds. All the IDs are valid. The extra seconds came from pairing every study observation with every task belonging to the same learner.

A join produces a row for each matching pair. A many-to-one join from observations to a unique learner is normally safe for adding a learner attribute. A join between two collections of children on the parent ID produces a different unit, one event-task pairing. That unit might never have existed in the product. The fixture records no link between an activity event and a particular assignment.

## Choose the output key first

The requested result has one row per registered learner. Reduce activity to one total per learner, reduce tasks to one count per learner and attach each summary to the register with a left join. A left join preserves the learner even when no summary exists on the right. Use zero for the number of assignments when the assignment extract is complete.

The diagram follows L1. Two independent reductions converge at the same key. At most one summary row can match that key on each side. This property makes a second sum over the output safe for additive measures.

```dot
"4 activity rows" -> "L1 1680 seconds" [label="sum"]
"2 task rows" -> "L1 2 tasks" [label="count"]
"L1 1680 seconds" -> "One L1 row" [label="uid"]
"L1 2 tasks" -> "One L1 row" [label="uid"]
```

## Worked example

L1 studied for 600, 300, 360 and 420 seconds, totaling 1,680 seconds. Tasks T1 and T2 create two matches per event in the naive query. Eight pairs sum to 3,360 seconds. The excess of 1,680 explains the entire discrepancy. L6 has 1,150 seconds and no tasks. An inner join would lose L6 and conceal part of the inflation.

Another shortcut uses SUM DISTINCT on durations. L2 and L1 each have a legitimate event lasting 420 seconds. Summing unique amounts across learners discards real work. Even within a learner the same duration can occur twice.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-joins` and add `study.py`, `clean.py`, `warehouse.py` from `course/examples/_shared`. Use SQLite 3.37 or newer via Python's sqlite3 module. The examples were checked with SQLite 3.45.3. The database lives only in memory. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
raw join (20, 8470)
[('L1', 1680, 2, 1), ('L2', 781, 1, 1), ('L3', 960, 1, 1), ('L4', 900, 1, 0), ('L5', 1319, 1, 1), ('L6', 1150, 0, 0)]
```

## Reading the result

The test adds a third task to L1. Assigned work increases by one while measured study time stays fixed. This mutation is stronger than checking one historical output because it directly tests independence between the measures.

The task table is a snapshot. Its done flag does not record when completion happened. To measure weekly completions request a dated task history. Joining a current flag to old activity would project the current state into the past.

## Interview questions

### Why start with learners?

It is the population being described. If the request is limited to learners with qualifying events, define that population explicitly before attaching tasks.

### Could COUNT DISTINCT solve the whole query?

It can recover unique task counts from duplicated pairs, but it leaves repeated seconds and unnecessary join work. Aggregate the children at their own grain.

### How would you calculate time per task?

Obtain an event-to-task mapping with an allocation rule for shared sessions. Verify that allocations sum to each original duration. A learner ID alone cannot establish attribution.

## Revision

Predict match multiplicity. Reduce each child to the result key. Preserve unmatched parents. Test that adding a task cannot create study time.
