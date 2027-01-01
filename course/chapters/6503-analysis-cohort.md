{"id": "analysis-cohort", "p": "analysis", "g": "Data analysis", "module": "Product and business metrics", "title": "Cohort retention and churn", "level": "Intermediate", "tags": ["Keep a future retention cell separate from a real zero", "Product and business metrics"], "prerequisites": "Weekly active sets, SQL CTEs and outer joins", "related": ["analysis-funnel", "analysis-weekly-query"], "sources": {"[GA4] Cohort exploration - Analytics Help": "https://support.google.com/analytics/answer/9670133?hl=en", "Amplitude · Interpret your retention analysis": "https://amplitude.com/docs/analytics/charts/retention-analysis/retention-analysis-interpret", "The WITH Clause": "https://www.sqlite.org/lang_with.html", "Built-in Aggregate Functions": "https://www.sqlite.org/lang_aggfunc.html"}, "date": "2027-01-01", "project": true}

## Keep a future retention cell separate from a real zero

A retention table shows zero percent in the second week for the newest registrations. A manager wants to contact everyone who stopped studying. The data ends before that second week begins. An incomplete observation period has been displayed as if every person failed to return.

A cohort groups people by a shared starting event. Here membership is determined by the Monday UTC week of registration. Age zero is that signup week. Age one is the next calendar week. Calendar cohorts offer a common reporting rhythm but give people who join on Sunday less initial opportunity than those who join on Monday.

## Specify what retention means

For each age count original cohort members with at least one qualifying event in that exact calendar week and divide by the original cohort size. The denominator includes people who did not study in week zero. This is signup-cohort activity retention. A report about returns among initially active people must explicitly restrict the starting membership.

Create all three ages for each observed cohort. Left join unique learner-week activity to preserve people without a return. For an age beyond the observation boundary return SQL NULL. Only a fully observed cell with no qualifying members receives a numeric zero. The diagram contrasts those two states.

```dot
"May 11 signup L5" -> "May 18 observed" [label="age 1"]
"May 18 observed" -> "0 of 1" [label="299 seconds"]
"May 18 signup L6" -> "May 25 outside" [label="age 1"]
"May 25 outside" -> "Unknown" [label="NULL"]
```

## Worked example

The first signup cohort contains L1, L2, L3 and L4. In week zero L1, L2 and L4 qualify. In week one L1, L2 and L3 qualify. Both rates are 75 percent, but the sets differ. Only L1 and L2 qualified in both weeks. Among those initially active, two of three returned, or about 66.67 percent.

In the third observed week only L1 from that cohort qualifies. The age-two rate is one of four. The May 11 cohort's next-week rate is zero because L5's 299 seconds fall short. The May 18 cohort has no next-week evidence.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-cohort` and add `study.py`, `clean.py`, `warehouse.py` from `course/examples/_shared`. Use SQLite 3.37 or newer via Python's sqlite3 module. The examples were checked with SQLite 3.45.3. The database lives only in memory. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
(1, 0, 4, 3, 0.75)
(1, 1, 4, 3, 0.75)
(1, 2, 4, 1, 0.25)
(2, 0, 1, 1, 1.0)
(2, 1, 1, 0, 0.0)
(2, 2, 1, None, None)
(3, 0, 1, 1, 1.0)
(3, 1, 1, None, None)
(3, 2, 1, None, None)
initially active ['L1', 'L2'] 3
```

## Reading the result

The cross join creates the reporting grid. DISTINCT removes repeat events before the join so each cohort member contributes one row per age. The 1.0 multiplier forces fractional division. The last parameter represents the last fully observed week. In production derive it from the ingestion ledger and suppress cohorts that have not yet begun.

Define churn before taking a complement. The share of previously active learners missing the next week is one third for the first transition. A single missed week cannot establish permanent departure. Report reactivation separately and preserve the return window.

## Interview questions

### Why keep the cohort denominator fixed?

It measures behavior of the original population over time. Replacing the denominator with surviving users produces a conditional transition rate that can hide earlier losses.

### How can two 75 percent cells contain different users?

One learner can return while another stops. Compare the sets of retained, newly active and missing members before inferring stability.

### How would you compare cohorts of different ages?

Compare the same completed age, exclude pending cells and weight by eligible people for an overall rate. Averaging a one-person cohort with a much larger one gives each cohort equal influence.

## Revision

State cohort entry and age boundaries. Deduplicate before joining. Preserve unobserved cells as null. Define churn separately from inactivity.
