{"id": "analysis-present", "p": "analysis", "g": "Data analysis", "module": "Analytics portfolio", "title": "Present a dashboard to stakeholders", "level": "Intermediate", "tags": ["Present the investigation in ninety seconds", "Analytics portfolio"], "prerequisites": "Dashboard filters and audience definitions", "related": ["analysis-dashboard", "analysis-drop"], "sources": {"Communicating quality, uncertainty and change – Government Analysis Function": "https://analysisfunction.civilservice.gov.uk/policy-store/communicating-quality-uncertainty-and-change/", "Tips for Designing a Great Power BI Dashboard - Power BI | Microsoft Learn": "https://learn.microsoft.com/en-us/power-bi/create-reports/service-dashboards-design-tips", "Design Power BI Reports for Accessibility - Power BI | Microsoft Learn": "https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-accessibility-creating-reports"}, "date": "2027-01-01", "project": true}

## Present the investigation in ninety seconds

A dashboard can be accurate and still leave a meeting without a decision. The presenter reads every number, switches between five filters and runs out of time before explaining uncertainty. Plan a short sequence in which each visual answers a question the audience needs resolved.

The product lead needs an action. The engineer needs reproducible evidence. The reviewer needs a way to challenge the conclusion. Start with the broad view, show one diagnostic slice, return to the broad view and state the next test. Keep a static companion table in case a live report cannot be opened.

## Prepare a speaking outline

Use the first twenty seconds for scope and decision, thirty for evidence, twenty for limitations and twenty for the action and owner. This allocation is a rehearsal aid. Read the text aloud and shorten it if needed. Avoid technical terms that require opening the code to understand the recommendation.

The diagram gives the presentation order. It includes a reset after the desktop example. Leaving a device restriction active while discussing all learners would cause a visible disagreement between the chart and the narration.

```dot
"All learners" -> "Desktop slice" [label="locate decline"]
"Desktop slice" -> "All learners again" [label="reset"]
"All learners again" -> "Timer evidence" [label="two defects"]
"Timer evidence" -> "Decision" [label="investigate"]
```

## Worked example

Open with “I recommend one day of measurement review before proposing reminders. In this synthetic study, active learners fell from four to two between the weeks starting May 11 and May 18. We counted each person once after five minutes in a single accepted event.”

Show the device slice. “Mobile registrations stayed at two active learners. Desktop registrations went from two to zero. One person recorded 299 seconds. Another had a timer outside the supported range. The registration device tells us where they enrolled. We still need the client used this week.”

Return to all devices. “The number of accepted events stayed at five in both weeks. The telemetry owner should check timer logs and missing session links. We will compare the corrected counts and decide whether the decline still warrants a product experiment.”

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-present` and add `study.py`, `clean.py`, `bi.py` from `course/examples/_shared`. No packages are needed. Run this in a fresh lab folder. It writes Activity.csv, Learner.csv and Dates.csv. The Python tests verify the data and expected results independently of the BI software. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
Synthetic signup devices, May 2026 UTC
Scope | May 11 | May 18 | Change | Accepted events
All | 4 | 2 | -50% | 5 to 5
Desktop | 2 | 0 | -100% | 3 to 1
Mobile | 2 | 2 | +0% | 2 to 4
Active means at least one event of 300 or more accepted seconds.
The telemetry owner will inspect unresolved timing errors.
```

## Reading the result

The backup artifact includes the scope and date labels beside the numbers. Show it as a plain-text alternative or transfer it to an accessible table. The script recreates the expected values for each selection. It cannot verify which filters a presenter leaves on screen. Check that visibly before the meeting.

When asked whether desktop caused the drop, acknowledge the missing client field. When asked whether the change will persist, point to the three-week window. Separate what can be answered now from the data that would resolve each open question.

## Interview questions

### Why start with the recommendation?

It tells the audience what decision the evidence supports. If the result is uncertain, lead with the specific investigation being proposed and its scope.

### Why show counts alongside a 50 percent decline?

A difference of two people is highly sensitive to individual records. The denominator prevents a relative movement from suggesting unwarranted scale.

### How would you handle a contradictory live value?

Stop the comparison, record the active filters and coverage date and compare them with the frozen table. Resolve the discrepancy before asking the audience to act.

## Revision

Rehearse a short decision sequence. Keep an accessible fallback. Reset filters before summarizing. Give each unresolved question an owner and a next check.
