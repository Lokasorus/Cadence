{"id": "analysis-decision", "p": "analysis", "g": "Data analysis", "module": "Analytical thinking", "title": "From a business question to a decision", "level": "Beginner", "tags": ["Turn a surprising chart into a decision a team can make", "Analytical thinking"], "prerequisites": "Python lists, sets and basic percentages", "related": ["devops-slo", "mern-planner"], "sources": {"How to set performance metrics for your service - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/measuring-success/how-to-set-performance-metrics-for-your-service", "Measuring the success of your service - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/measuring-success/measuring-the-success-of-your-service", "The Government Data Quality Framework - GOV.UK": "https://www.gov.uk/government/publications/the-government-data-quality-framework/the-government-data-quality-framework", "The AQuA Book - GOV.UK": "https://www.gov.uk/government/publications/the-aqua-book-guidance-on-producing-quality-analysis-for-government"}, "date": "2027-01-01", "project": true}

## Turn a surprising chart into a decision a team can make

A hypothetical Cadence team has one afternoon to investigate a fall in weekly study activity. One teammate wants to send reminders to every learner. Another suspects the event collection changed. A chart can establish that recorded activity fell. It cannot establish that a reminder would help. Write down which decision the evidence can support before choosing the calculation.

The decision owner is the study product lead. The options are to investigate missing activity first, test an opt-in reminder with a small group or leave the experience unchanged. Use a simple triage rule for this exercise. If the number of weekly active learners falls by at least a quarter and there are unresolved data-quality flags in the comparison, investigate measurement before proposing outreach. This threshold is a planning assumption. It has no claim to statistical significance.

## Meet the synthetic case

The study extract spans May 4 through May 24, 2026 UTC. The first boundary is included and May 25 at midnight is excluded. Weeks start on Monday. Six fictitious learners open eighteen sessions. Twenty-one event deliveries include a repeated identifier, a missing duration, an implausible duration, an opening event and an unmatched session. Six tasks record their current completion status. The experiment table assigns one arm per learner using seed 42. No real learner data or tracking is involved.

The companion business fixture supplies six USD orders, three partial refunds and six support tickets over the same dates. Monetary values use integer cents. Customer keys are separate from learner keys. Never join them by similar-looking numbers. These fixtures will support later analysis from several perspectives without changing the underlying observations.

## Define the first metric

A weekly active learner has at least one accepted study event lasting 300 seconds or more, attributed to the UTC week of the session start. Count the learner once within that week. Exclude durations outside zero through 7,200 seconds pending review. Keep shorter valid sessions for other metrics. The diagram shows the successive changes in counting unit from deliveries to focused observations to unique learners.

```dot
"21 deliveries" -> "16 valid study rows" [label="classify 5"]
"16 valid study rows" -> "12 qualifying rows" [label="at least 300 s"]
"12 qualifying rows" -> "Weekly learner sets"
"Weekly learner sets" -> "3 then 4 then 2"
"3 then 4 then 2" -> "Audit before action"
```

## Worked example

Inspect the first raw row. Event E01 describes session S01. The session links to L1 and starts at 09:00 UTC on May 4. Its 600 seconds qualify. A second delivery of E01 contributes nothing. L1 has a separate 300-second study event that same day. Both distinct observations count toward time spent, but L1 contributes only one person to the week.

In the second week the qualifying IDs are L1, L2, L3 and L5. In the third they are L1 and L6. Subtracting gives two fewer active learners. Divide the change by the prior four to get a decline of 50 percent. A missing duration in week two and an implausible reading in week three make a measurement review relevant. A previous count of zero would make the relative change undefined.

The scripts show the complete fixture, cleanup rules and decision calculation. Run them unchanged first. Later change the qualification threshold locally and inspect which IDs move before deciding whether the business conclusion is sensitive to the definition.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-decision` and add `study.py`, `business.py`, `clean.py` from `course/examples/_shared`. No third-party packages are needed. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
study {'learners': 6, 'sessions': 18, 'events': 21, 'tasks': 6, 'experiments': 6}
business {'sales': 6, 'refunds': 3, 'support': 6}
valid 16 qualifying 12
1 ['L1', 'L2', 'L4']
2 ['L1', 'L2', 'L3', 'L5']
3 ['L1', 'L6']
audit measurement
```

## Reading the result

The handoff to the product lead should be short. Recorded weekly activity fell from four learners to two. Check the two suspect durations and session coverage before attributing the fall to motivation. The small sample and changing registration population make this an investigation trigger. No evidence here estimates reminder effectiveness.

The sample is deliberately tiny so one learner can change the result substantially. In a larger system retain daily source totals, metric versions and a refresh timestamp. Compare data collection across devices and check whether a missing day represents no activity or an incomplete extract.

## Interview questions

### Why choose distinct learners instead of session count?

The question concerns reach. Frequent return visits by one learner can increase sessions without expanding reach. For depth of engagement report sessions or minutes per active learner alongside it.

### Can we conclude that two specific people stopped studying?

The total changed by two, but the sets have both exits and entries. Three prior active IDs disappeared and one new ID appeared. Offline activity and missing measurements can also affect membership.

### What evidence would justify testing reminders?

Verify the event pipeline, identify a recurring eligible segment and investigate reasons for inactivity with consent. Define a measurable outcome and guardrails, then evaluate a controlled intervention before broad rollout.

## Revision

Name the decision, owner and alternatives. Define the unit, time window and exclusions. Reconcile individual records with totals. Distinguish an observed change from a causal explanation.
