{"id": "analysis-sampling", "p": "analysis", "g": "Data analysis", "module": "Analytical thinking", "title": "Sampling and selection bias", "level": "Intermediate", "tags": ["Measure who could appear in an exit survey", "Analytical thinking"], "prerequisites": "Sets, ratios and combinations", "related": ["analysis-denominators", "analysis-schema"], "sources": {"3.2.2 Probability sampling": "https://www150.statcan.gc.ca/n1/edu/power-pouvoir/ch13/prob/5214899-eng.htm", "3.2.3 Non-probability sampling": "https://www150.statcan.gc.ca/n1/edu/power-pouvoir/ch13/nonprob/5214898-eng.htm", "How to set performance metrics for your service - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/measuring-success/how-to-set-performance-metrics-for-your-service"}, "date": "2027-01-01", "project": true}

## Measure who could appear in an exit survey

A designer asks learners who just completed five minutes of study whether reaching five minutes is easy. Every response comes from someone who already succeeded. Even perfect response rates cannot recover people who left before the question appeared. This is selection bias, a systematic difference between the group observed and the group the decision concerns.

The target population here is all six learners registered by the end of May 24 UTC. A sampling frame is the list from which invitations can be drawn. A sample is the subset drawn from that frame. Respondents form a further subset. Diagnose each transition separately. A randomly selected name can still go unanswered.

## Separate a narrow frame from chance variation

Use week-three activity as a known binary outcome to test proposed recruitment methods. In a real survey a subjective answer would be unknown outside the respondents. Here complete enumeration lets us see exactly what a poor design loses. An exit prompt after a qualifying study action gives everyone else zero probability of inclusion. Randomizing among successful learners leaves that exclusion intact.

The diagram compares two ways to select two people. With a uniform draw without replacement from the register, each pair has equal probability. Individual samples will vary even when their average equals the population value.

```dot
"Register 6" -> "Exit prompt 2" [label="success required"]
"Exit prompt 2" -> "Both active" [label="only possible pair"]
"Register 6" -> "15 pairs" [label="choose any two"]
"15 pairs" -> "0, 1 or 2 active" [label="varies by sample"]
```

## Worked example

L1 and L6 qualify. Drawing the only possible pair at the exit prompt yields 100 percent active against a population rate of one third. From the full register there are fifteen pairs. Six consist of two inactive learners, eight contain one active learner, and one contains both active learners.

Compute the average of the fifteen sample proportions. Each active learner appears in five pairs, contributing five half-points. Together they contribute five points divided across fifteen samples. The expected value agrees with the register. Yet the all-active pair can still occur in a fair random draw.

```math
E[\hat p]=\frac{6(0)+8(1/2)+1(1)}{15}=\frac13
```

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-sampling` and add `study.py`, `clean.py` from `course/examples/_shared`. No third-party packages are needed. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
exit 1 population 1/3
[('0', 6), ('1/2', 8), ('1', 1)]
seeded draw ['L6', 'L1'] 1
unreachable at exit ['L2', 'L3', 'L4', 'L5']
```

## Reading the result

The seeded draw makes one recruitment example reproducible. Enumeration establishes the average over the design. Changing the seed changes a particular sample and cannot repair a biased invitation policy. Enumerating all pairs is practical for six registrations. For millions of accounts, draw directly and log selection probabilities.

Recruit from the register, record invitation and response counts by device and prior activity, and offer an accessible way to reply outside the study screen. If inactive users still never respond, disclose that gap. If the actual goal is feedback about the completion animation, narrow the target explicitly to viewers and verify exposure.

## Interview questions

### Is an exit survey always biased?

Its coverage depends on the question. It can reach viewers of the exit screen. For a question about abandonment before that screen, recruit from an earlier point.

### Why might two random respondents both be active?

One of fifteen possible pairs contains both successes. Examine the selection mechanism and sample size before diagnosing bias from an extreme result.

### Can inverse probability weights reconstruct the four excluded people?

Their inclusion probability is zero. No finite weight represents them. Add an independent invitation route, then assess remaining nonresponse within each covered group.

## Revision

Name the target, frame, draw and respondents. Look for zero inclusion probabilities. Separate chance variation from selection and response bias.
