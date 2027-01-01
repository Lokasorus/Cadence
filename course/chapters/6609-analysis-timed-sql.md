{"id": "analysis-timed-sql", "p": "analysis", "g": "Data analysis", "module": "Analytics portfolio", "title": "Practice a timed SQL and insights interview", "level": "Advanced", "tags": ["Answer a retention question in twenty minutes", "Analytics portfolio"], "prerequisites": "SQLite conditional aggregation and window functions", "related": ["analysis-weekly-query", "analysis-cohort", "analysis-rolling"], "sources": {"Window Functions": "https://www.sqlite.org/windowfunctions.html", "The WITH Clause": "https://www.sqlite.org/lang_with.html", "Built-in Aggregate Functions": "https://www.sqlite.org/lang_aggfunc.html", "Date And Time Functions": "https://www.sqlite.org/lang_datefunc.html"}, "date": "2027-01-01", "project": true}

## Answer a retention question in twenty minutes

A mock interviewer asks which signup device retained more active learners from the week starting May 11 into the week starting May 18. They also want a business interpretation and a test that catches duplicate returns. The question sounds like a comparison of two weekly charts. It actually requires matching the same people across time.

Allocate three minutes to clarify the population, seven to write the query, five to test it and five to explain the findings. Use a stopwatch independently of the program. The script checks the answer without giving different results to faster machines. Hide the implementation while attempting the exercise.

## Candidate brief

Use SQLite with the supplied learners and activity tables. A learner is active if at least one accepted event in the specified Monday UTC week lasts 300 seconds or more. The denominator is distinct active learners in the prior week. The numerator is the subset active again in the immediately following week. Group by signup device and show every device in the register, including groups without any eligible prior learner.

Return device, eligible count, retained count and retention fraction. Use null when there is no denominator. Explain why new learners cannot enter the numerator and why an extra return event must leave the fraction unchanged. The diagram shows the required intersection, which is easy to miss if the interview starts with raw SQL.

```dot
"Week 2 actives" -> "Prior device groups" [label="unique uid"]
"Week 3 actives" -> "Return match" [label="same uid"]
"Prior device groups" -> "Return match" [label="left join"]
"Return match" -> "Retention" [label="divide by prior"]
```

## Worked example

Mobile registrations active in week two are L1 and L3. Week three has L1 and L6. The intersection contains L1 only. The mobile fraction is one divided by two. A naive ratio of current and prior totals gives two divided by two, incorrectly implying full retention.

Desktop registrations in week two are L2 and L5. Neither qualifies in week three. The desktop rate is zero of two. Combining groups gives one retained learner among four prior actives. The current audience contains two because L6 is a new entrant.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-timed-sql` and add `study.py`, `clean.py`, `warehouse.py` from `course/examples/_shared`. Use SQLite 3.37 or newer via Python's sqlite3 module. The examples were checked with SQLite 3.45.3. The database lives only in memory. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
[('desktop', 2, 0, 0.0), ('mobile', 2, 1, 0.5)]
('tablet', 0, 0, None)
follow-up incomplete
```

## Reading the result

The second join uses the prior active key. Joining current activity directly to the learner register would admit L6. DISTINCT ensures one row per person per week, so a second qualifying event for L1 leaves the result unchanged. The additional tablet registration tests a group with no previous activity.

## Closing answer

Mobile retained one of two prior active learners and desktop retained zero of two. The sample is too small to rank platforms reliably. Device is measured at signup. Inspect missing timer evidence and actual platform usage before recommending a change.

## Interview questions

### How would you score a partially correct query?

Give credit for the correct denominator and deduplication separately. A solution that drops every zero-return group needs an outer-join correction before it can support a comparison.

### Why test a third device?

It exposes accidental inner joins and division by zero. In a report limited deliberately to eligible groups, state the exclusion before changing the query.

### How would you generalize to consecutive transitions?

Build unique learner-week rows, join them to the following week and attach a completed-window calendar. Exclude future transitions and compare a hand-calculated pair before automating the full matrix.

## Revision

Clarify eligibility before coding. Match identities across weeks. Test duplicates, empty groups and incomplete follow-up. End with count, caveat and action.
