{"id": "analysis-engagement", "p": "analysis", "g": "Data analysis", "module": "Product and business metrics", "title": "Active users and engagement", "level": "Beginner", "tags": ["Separate reach from frequency and study depth", "Product and business metrics"], "prerequisites": "Distinct counts and Monday reporting windows", "related": ["analysis-weekly-query", "analysis-dashboard"], "sources": {"User stickiness - Analytics Help": "https://support.google.com/analytics/answer/12993725?hl=en", "[GA4] Understand user metrics - Analytics Help": "https://support.google.com/analytics/answer/12253918?hl=en", "How to set performance metrics for your service - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/measuring-success/how-to-set-performance-metrics-for-your-service"}, "date": "2027-01-01", "project": true}

## Separate reach from frequency and study depth

A team sees four active learners in week two and only two in week three. They worry that the remaining learners also studied less. A distinct account count describes reach. It cannot tell us how often those people returned or how much focused time each recorded. Decompose activity into measures with compatible populations before drawing a behavioral conclusion.

For this exercise a daily active learner has at least one accepted event lasting 300 seconds or more on a UTC date. Weekly active learners are the union of those daily sets over a Monday week. A learner-day is a unique pairing of an account and a date. Several qualifying sessions by the same learner on one date produce a single learner-day.

## Choose compatible units

Average daily actives over the seven dates and divide by weekly active learners. Under this definition the ratio equals the average fraction of days on which a weekly active learner qualified. It differs from a single day's count divided by a rolling seven-day count. Document the calendar before comparing with another tool's stickiness metric.

```math
\frac{\mathrm{mean\ daily\ actives}}{\mathrm{weekly\ actives}}
=\frac{\text{qualifying learner-days}}{7\,\text{weekly actives}}
```

The diagram shows how a single filtered event set supports three reductions. Time counts every qualifying duration. Frequency collapses same-day repeats. Reach also collapses returns on different days.

```dot
"Qualifying events" -> "Active learners" [label="unique IDs"]
"Qualifying events" -> "Learner-days" [label="ID and date"]
"Qualifying events" -> "Focused seconds" [label="sum"]
```

## Worked example

In week one L1 studies twice on May 4. L2 qualifies on May 5 and L4 on May 8. Four events give three learner-days and three active learners. The ratio is three divided by twenty-one, or 14.29 percent. Counting both openings for L1 would overstate frequency.

In week two L5 qualifies on two different days, producing five learner-days among four active learners. In week three L6 qualifies on May 18 and May 22, and L1 qualifies on May 20. That is three learner-days for two people. The ratio rises to 21.43 percent even as reach falls.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-engagement` and add `study.py`, `clean.py` from `course/examples/_shared`. No third-party packages are needed. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
1 3 3 14.29% 740.00
2 4 5 17.86% 570.25
3 2 3 21.43% 785.00
```

## Reading the result

Qualifying seconds per active learner rise from 570.25 in week two to 785 in week three. This conditional average refers to the people who crossed the cutoff in each week. A change in membership can raise it even if no individual increased study time. Compare matched users separately and show how many remain.

An empty active set makes both ratios undefined. A partial week has fewer than seven days of observation. Do not silently divide by seven when describing a partial period as if it were complete.

## Interview questions

### Why count learner-days instead of events?

It measures days of participation while limiting repeated opens on one day. For workload sizing, retain all valid events and their durations.

### Could the ratio rise while fewer people return?

Yes. A small group of frequent users can dominate the surviving population. Show numerator, denominator and the overlap between periods.

### How would you evaluate a reminder intended to build a habit?

Randomize eligible accounts and measure subsequent active days per assigned account, including zero days. Conditioning only on those who become active can distort the comparison.

## Revision

Define the qualifying action and calendar. Separate people, learner-days and seconds. Report conditional metrics beside their changing denominator.
