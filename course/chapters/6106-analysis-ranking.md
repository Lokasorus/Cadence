{"id": "analysis-ranking", "p": "analysis", "g": "Data analysis", "module": "SQL for analysts", "title": "Window partitions and ranking", "level": "Intermediate", "tags": ["Rank learners within a week and keep meaningful ties", "SQL for analysts"], "prerequisites": "Grouped SQL summaries and ordering", "related": ["analysis-cte", "analysis-aggregate"], "sources": {"Window Functions": "https://www.sqlite.org/windowfunctions.html", "SELECT": "https://www.sqlite.org/lang_select.html", "The WITH Clause": "https://www.sqlite.org/lang_with.html"}, "date": "2027-01-01", "project": true}

## Rank learners within a week and keep meaningful ties

A report needs the top two learners by measured seconds for every week. Sorting the whole activity table and taking two rows produces only two events across the entire period. Grouping by learner first still mixes different weeks. Build one row per learner per week and rank those rows independently inside each week's partition.

A window function computes a result for each row using other rows in a related set. PARTITION BY divides the input into separate competitions. The window ORDER BY defines position within each competition. It does not guarantee final display order. Use a separate outer ORDER BY to make the report predictable.

## Decide how ties consume positions

ROW_NUMBER gives every row its own sequential number. Add a stable tie-breaker such as learner ID when exactly two slots are available. RANK assigns equal positions to equal values and leaves gaps after a tie. DENSE_RANK gives equal values the same rank but uses the next integer for the next distinct value.

The diagram follows the first week after summing all valid seconds, including short observations. It shows why the next learner can occupy position three under one rule and position two under another. Including the learner ID inside the RANK ordering would destroy the tie.

```dot
"L1 900" -> "First place" [label="rank 1"]
"L4 900" -> "First place" [label="rank 1"]
"First place" -> "L2 480" [label="rank 3, dense 2"]
"L2 480" -> "L3 120" [label="rank 4, dense 3"]
```

## Worked example

L1's 600 and 300 seconds total 900. L4 also has 900. L2 records 420 and 60 for 480. L3 records 120. Ordered by total descending and identifier ascending, L1 and L4 receive sequence numbers one and two. Both have competition rank one. Two learners outrank L2, so its rank is three. Only one distinct total exceeds 480, so its dense rank is two.

A reward for the top two distinct score levels includes L2. Exactly two interview slots cannot include three people. In that case agree on a fair tie policy before publishing. Alphabetical IDs here make a deterministic test, with no claim of fairness.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-ranking` and add `study.py`, `clean.py`, `warehouse.py` from `course/examples/_shared`. Use SQLite 3.37 or newer via Python's sqlite3 module. The examples were checked with SQLite 3.45.3. The database lives only in memory. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
(1, 'L1', 900, 1, 1, 1)
(1, 'L4', 900, 2, 1, 1)
(2, 'L5', 1020, 1, 1, 1)
(2, 'L3', 600, 2, 2, 2)
(3, 'L6', 1150, 1, 1, 1)
(3, 'L1', 420, 2, 2, 2)
top bands ['L1', 'L4', 'L2']
```

## Reading the result

Filtering on slot requires a query level outside the window calculation. To include all ties at competition rank two change the outer predicate to `place<=:n`. To select two distinct totals use `band<=:n`. Test a case with two learners tied at the second position because that is where a fixed-capacity report can overflow.

Aggregating first reduces the rows the engine must order. A ranking over individual observations answers a different question and can award several positions to the same person.

## Interview questions

### Why partition by week instead of grouping by week alone?

Grouping by week would collapse everyone into one total. Partitioning keeps each learner-week row available for comparison.

### What breaks if uid is added to the RANK window?

Equal scores become different ordering tuples. Use the identifier only for the deterministic slot and final presentation if equal scores should share a rank.

### How would you include registered people with no activity?

Construct eligible learner-week pairs before joining totals. Decide whether missing evidence deserves zero or an unranked status. A missing feed should not create a mass tie.

## Revision

Aggregate to competitors. Partition by the competition. Specify tie semantics, filter outside the window and order the final display.
