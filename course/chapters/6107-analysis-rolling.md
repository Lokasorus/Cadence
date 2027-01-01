{"id": "analysis-rolling", "p": "analysis", "g": "Data analysis", "module": "SQL for analysts", "title": "LAG LEAD and rolling windows", "level": "Intermediate", "tags": ["Compare an observed day with its neighbors", "SQL for analysts"], "prerequisites": "Window order and grouped rows", "related": ["analysis-ranking", "analysis-windows"], "sources": {"Window Functions": "https://www.sqlite.org/windowfunctions.html", "The WITH Clause": "https://www.sqlite.org/lang_with.html", "Date And Time Functions": "https://www.sqlite.org/lang_datefunc.html"}, "date": "2027-01-01", "project": true}

## Compare an observed day with its neighbors

A dashboard labels May 8 as an increase over yesterday. The previous recorded activity in the extract is May 6. There is no May 7 row in the daily summary. A window function that steps back one row is working correctly, yet the label makes a claim about a date that the query never inspected.

LAG retrieves a value from an earlier row in the ordered partition. LEAD retrieves a value from a later one. Without an explicit offset each moves by one row. Outside the partition they return null by default. A rolling aggregate instead combines values over a frame, the subset of the partition selected for the current row.

## Define the frame in words

Group accepted events by UTC date before applying the window. A daily total must occupy one row even when several events occur together. Order by that unique date. The frame ROWS BETWEEN 2 PRECEDING AND CURRENT ROW covers at most three observed dates. At the start of the series it contains fewer rows. Count those rows along with the average so a partial frame is visible.

The diagram follows the frame ending on May 8. LAG and LEAD identify the nearest observations on either side. Neither operation guarantees adjacent calendar days. Use LEAD for retrospective analysis only when predicting a future value would otherwise leak information.

```dot
"May 5 · 420" -> "May 6 · 120" [label="next row"]
"May 6 · 120" -> "May 8 · 900" [label="gap of two days"]
"May 8 · 900" -> "May 10 · 60" [label="lead"]
"May 8 · 900" -> "Mean 480" [label="last three rows"]
```

## Worked example

May 8 records 900 seconds and the previous observation has 120, giving an increase of 780 seconds over the previous observed date. The next recorded date is May 10. The three available observations ending on May 8 sum to 1,440 seconds. Divide by three to obtain 480.

A calendar-based three-day average ending on May 8 would use May 6, 7 and 8. If May 7 is known to have zero activity it becomes 340 seconds. If coverage is unknown, treating the gap as zero makes an unsupported assumption. Label the first calculation as observed-day average until coverage is established.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-rolling` and add `study.py`, `clean.py`, `warehouse.py` from `course/examples/_shared`. Use SQLite 3.37 or newer via Python's sqlite3 module. The examples were checked with SQLite 3.45.3. The database lives only in memory. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
('2026-05-04', 900, None, '2026-05-05', None, 1, 900.0)
('2026-05-05', 420, '2026-05-04', '2026-05-06', -480, 2, 660.0)
('2026-05-06', 120, '2026-05-05', '2026-05-08', -300, 3, 480.0)
('2026-05-08', 900, '2026-05-06', '2026-05-10', 780, 3, 480.0)
```

## Reading the result

The outer filter deliberately follows the window. Requesting a display beginning May 8 still gives the first displayed point a complete history. Moving that filter into the daily input removes the earlier rows, making the first delta null and the first moving average equal to 900.

A full-history calculation can be expensive. For a bounded display request fetch enough prior observations for the frame and enough following rows for LEAD. Three prior calendar days may be insufficient when the data is sparse.

## Interview questions

### Why is the first delta null?

There is no prior observation in the partition. An explicit zero default would assert a known earlier value. Use it only when that baseline is part of the contract.

### Does narrowing the frame constrain LAG in SQLite?

LAG and LEAD use partition offsets and ignore the frame specification. The rolling AVG respects the frame. Filter the result explicitly if the neighbor must be exactly one day away.

### How would you compute a separate series for each learner?

Group by learner and date, partition the window by learner and order by date. If inactive days must count, first create the eligible learner-day grid.

## Revision

Aggregate before ordering. Distinguish offsets from frames. Keep history outside the display cutoff and state whether a day means a row or a calendar date.
