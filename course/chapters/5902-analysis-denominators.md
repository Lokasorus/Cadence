{"id": "analysis-denominators", "p": "analysis", "g": "Data analysis", "module": "Analytical thinking", "title": "Metric definitions and denominators", "level": "Beginner", "tags": ["Explain how two active learners can mean two different rates", "Analytical thinking"], "prerequisites": "Fractions, percentages and unique IDs", "related": ["analysis-decision", "devops-slo"], "sources": {"How to set performance metrics for your service - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/measuring-success/how-to-set-performance-metrics-for-your-service", "[GA4] Understand user metrics - Analytics Help": "https://support.google.com/analytics/answer/12253918?hl=en", "The Government Data Quality Framework - GOV.UK": "https://www.gov.uk/government/publications/the-government-data-quality-framework/the-government-data-quality-framework"}, "date": "2027-01-01", "project": true}

## Explain how two active learners can mean two different rates

A weekly dashboard reports that two of six registered learners studied in the final week. A colleague reports that two of four learners with measured study durations qualified. Both calculations can be correct. Their denominators describe different populations. An analyst needs to explain which decision each rate supports and whether every numerator member belongs to the denominator.

Write a metric contract before calculating. Specify the unit, observation window, eligibility rule, qualifying action, deduplication key and treatment of missing data. Here the unit is a distinct learner. Weeks are Monday to Monday in UTC, starting May 4, 2026. Count a learner once when at least one valid study event tied to a session starting that week lasts between 300 and 7,200 seconds inclusive.

## Separate reach from conversion

For population reach, include every learner registered before the end of that week. This includes midweek arrivals with less time to act. For conversion after opening, use only distinct learners who started a session during the week, including those whose duration was missing or invalid. That second measure asks what happened after someone showed up. It hides people who never opened a session.

```math
\text{reach}=\frac{|A_w|}{|R_w|},\qquad
\text{open-to-study rate}=\frac{|A_w|}{|O_w|}
```

The diagram narrows the population. A valid numerator is contained in both sets. If that relationship fails, investigate the join keys or timestamp boundaries before reporting a percentage.

```dot
"Registered by week end" -> "Opened a session" [label="5 of 6"]
"Opened a session" -> "Studied 300 s" [label="2 of 5"]
"Registered by week end" -> "Studied 300 s" [label="2 of 6"]
```

## Worked example

In week three the raw session owners are L3, L6, L1, L2, L6 and L5. Deduplicate by learner and there are five openers. L2's duration of 86,400 seconds is outside the measurement range, but the session opening is still real in the fixture. Counting only accepted study rows would silently remove L2 and produce a denominator of four.

Use all five openers and the conversion rate is 40 percent. The registered population is six and reach is about 33.33 percent. Restricting to the four people with valid measured durations yields 50 percent. Name that third population precisely. It answers a conditional question and can overstate conversion if incomplete measurements correlate with failed sessions.

In week one L5 and L6 had not joined. Using all six learners retroactively would lower the rate from three of four to three of six. Compute eligibility at each period end.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-denominators` and add `study.py`, `clean.py` from `course/examples/_shared`. No third-party packages are needed. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
1 3 75.00% 75.00% 75.00%
2 4 80.00% 80.00% 100.00%
3 2 33.33% 40.00% 50.00%
inconsistent population
```

## Reading the result

The week-three output demonstrates three denominators with the same numerator. Report both the counts and the rates. A comparison of rates across weeks should explain population growth and incomplete observations. If a metric is meant to represent a full seven-day opportunity, restrict eligibility to people registered before the start or use a fixed-length signup cohort.

An empty denominator leaves the rate undefined. Showing zero would imply eligible people existed and none acted. Preserve the missing state in charts and give the population count alongside it.

## Interview questions

### Why can an inner join bias a conversion rate?

Starting from matched valid events removes openers without usable outcomes. Start from eligible sessions and attach qualifying evidence separately. Keep missing observations visible.

### Which denominator helps diagnose onboarding reach?

Registered learners capture the people who never opened a session. Pair that measure with conversion among openers to separate acquisition of attention from study after opening.

### How would you compare two weeks with many new arrivals?

Report the original reach definition, then stratify by time since registration or use comparable start-of-week cohorts. If the direction changes, describe the population mix before claiming improvement.

## Revision

Define every population in words. Verify subset relationships. Preserve historical eligibility and empty denominators. Compare counts alongside percentages.
