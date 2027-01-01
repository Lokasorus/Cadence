{"id": "devops-incident", "p": "devops", "g": "DevOps and testing", "module": "Operations and reliability", "title": "Incident response and postmortems", "level": "Intermediate", "tags": ["Reconstruct an incident without guessing its cause", "Operations and reliability"], "prerequisites": "Structured logs and service objectives", "related": ["devops-error-budget", "devops-rollout-failure"], "sources": {"Google SRE - Root Cause Analysis for Probing Incident": "https://sre.google/workbook/incident-response/", "Google SRE - Blameless Postmortem for System Resilience": "https://sre.google/sre-book/postmortem-culture/", "Google SRE - Continuous Improvement To Get Reliability": "https://sre.google/workbook/implementing-slos/"}, "date": "2027-01-01"}

## Reconstruct an incident without guessing its cause

At 09:07 UTC a synthetic planner alert fires. Learners report failed saves. A deployment happened earlier that morning. The newest release is an obvious suspect, but a nearby event is only a hypothesis. Start with user impact and the safest recovery action. Keep an ordered record of observations, decisions and outcomes so that later analysis can distinguish what responders knew at each point.

An incident is an interruption requiring coordinated response. Assign an incident lead to coordinate decisions, an operations responder to investigate and mitigate, and a communications owner to share verified impact and the next update. One person can cover more than one role in a small exercise. Explicit ownership prevents duplicate changes and leaves a clear point of contact.

## Separate mitigation from explanation

First record which operation is failing and the affected interval. Pause risky changes. Compare versions and dependencies. In the exercise both application revisions lose the same database route. Restoring that route is a bounded mitigation. A fresh successful save, a readback and several healthy observation intervals support recovery. An independent follow-up investigates why the route changed and why the release checks missed it.

The diagram branches after verification. Operational recovery restores service. A postmortem records the mechanism, contributing conditions, useful responses and corrective work. Avoid assigning the problem to an individual when a repeatable system-level failure explains it.

```dot
"Failed saves" -> "Alert"
"Alert" -> "Coordinate response"
"Coordinate response" -> "Compare revisions"
"Compare revisions" -> "Restore route"
"Restore route" -> "Verify save and read"
"Verify save and read" -> "Follow-up review"
```

## Worked example

Use the synthetic timeline on May 6. The first recorded failure is at 09:04. Detection follows at 09:07, investigation begins at 09:09, mitigation lands at 09:16 and verification finishes at 09:20. Detection took three minutes. The observed interval from first failure to verified recovery is sixteen minutes. The first successful save may have occurred earlier than the verification timestamp.

In that interval 84 of 1,200 eligible saves failed. The affected request share is seven percent. The records do not establish that 84 different people were affected. A useful exercise update would say that save failures were observed, the dependency route was restored and successful readback has been verified. Retain the follow-up owner and due date.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
from datetime import datetime, timezone

rows = [
    ("detected","09:07"), ("impact","09:04"), ("mitigated","09:16"),
    ("investigating","09:09"), ("verified","09:20")
]
def analyze(events,bad,total):
    times = {}
    for name,clock in events:
        if name in times:
            raise ValueError("duplicate milestone")
        times[name] = datetime.fromisoformat("2026-05-06T"+clock).replace(tzinfo=timezone.utc)
    order = ["impact","detected","investigating","mitigated","verified"]
    if set(times) != set(order):
        raise ValueError("incomplete timeline")
    sequence = [times[k] for k in order]
    if sequence != sorted(sequence) or not 0 <= bad <= total or not total:
        raise ValueError("inconsistent evidence")
    def minutes(t):
        return int((t-sequence[0]).total_seconds()//60)
    return minutes(sequence[1]),minutes(sequence[-1]),bad/total

delay,duration,share = analyze(rows,84,1200)
assert (delay,duration) == (3,16)
print("detection",delay,"verified recovery",duration,"minutes")
print("failed saves",f"{share:.1%}")
for invalid in [rows[:-1],rows+[rows[0]],rows[:-1]+[("verified","09:10")]]:
    try:
        analyze(invalid,84,1200)
    except ValueError as error:
        print(error)
    else:
        raise AssertionError("bad timeline accepted")
```

```text
detection 3 verified recovery 16 minutes
failed saves 7.0%
incomplete timeline
duplicate milestone
inconsistent evidence
```

## Reading the result

The code sorts the named milestones by their intended sequence and checks chronological consistency. This exercise assumes detection after impact and one UTC day. Some incidents are detected before customer impact or span midnight. Capture complete timestamps and model the real event sequence in those cases. A missing verification milestone should remain unresolved.

A concrete postmortem action is to add a disposable route failure to release testing. Assign the platform owner a due date of May 13 and require the test to observe failed readiness and a successful save after repair. Another owner can verify alert coverage for both revisions. Close actions with evidence of improvement.

## Interview questions

### Why assign a communications owner?

Responders can focus on mitigation while another person publishes consistent verified updates. When impact is uncertain state the uncertainty and the next observation time.

### Why avoid calling this sample a mean recovery time?

It describes one incident and a specific definition of recovery. A mean requires a defined population of comparable incidents and consistent timestamps.

### How do you establish causality after service returns?

Reproduce the suspected failure safely, compare telemetry with the original timeline and test alternative explanations. If evidence remains incomplete, document uncertainty and add the observations needed next time.

## Revision

Record impact and UTC milestones. Coordinate one mitigation at a time. Verify the learner operation. Convert findings into owned, measurable actions.
