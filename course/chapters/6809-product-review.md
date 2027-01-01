{"id": "product-review", "p": "product", "g": "Product management", "module": "Delivery and product decisions", "title": "Run a stakeholder review and product retrospective", "level": "Intermediate", "tags": ["Leave the review with one decision and a testable action", "Delivery and product decisions"], "prerequisites": "Release gates, weighted error rates and evidence quality", "related": ["product-regression", "product-rollout"], "sources": {"DACI: A Decision-Making Framework | Atlassian Team Playbook": "https://www.atlassian.com/team-playbook/plays/daci", "Sprint Retrospective: How to Hold an Effective Meeting | Atlassian": "https://www.atlassian.com/team-playbook/plays/retrospective", "Analyse a research session - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/user-research/analyse-a-research-session"}, "date": "2027-01-01"}

## Leave the review with one decision and a testable action

At a demonstration, the designer reports an eight-point rise in successful study. Engineering wants to investigate stale locations. Support asks whether the feature will appear next week. The meeting ends with a promise to look into it. Nobody knows whether to prepare a release or who should return with evidence.

Separate a stakeholder review, which decides what the organization will do next, from a retrospective, where the team examines how it worked and chooses an improvement. Invite people who can challenge the interpretation. Give participants a way to contribute in writing. Leave the proposed solution open to disagreement.

## Decision review for the fictional section cue

**Roles.** Use DACI. The driver, a product engineer, assembles evidence and circulates the outcome. A single approver, the study product lead, chooses the next investment. Contributors include the researcher, accessibility reviewer and reader engineer. Inform support and curriculum editors of the decision. A safety incident still triggers the standing stop rule immediately.

**Pre-read.** Send the original thresholds, assignment and missingness audit, absolute counts, intervals, revision split, alternative explanations and remaining effort one working day ahead. Ask each contributor to write down one observation that would change their recommendation. Share approved aggregates only.

**Thirty-minute agenda.** Spend five minutes restating the choice and guardrails, eight checking the evidence, seven hearing dissent, five comparing options and five recording the decision. The driver reads the decision back. The approver confirms what remains disabled and when to reconsider.

**Record.** Defer expansion. Preserve ordinary reading. A contributor argues that unchanged chapters appear safe. Record the objection and the need for a separate prospective evaluation rather than treating an exploratory subset as permission. Inform support that no launch date is promised.

The diagram keeps the decision record distinct from the process improvement. A successful retrospective action can produce new evidence without reopening the launch automatically.

```dot
"Pre-read" -> "Decision review" [label="challenge evidence"]
"Decision review" -> "Decision log" [label="approver signs"]
"Decision log" -> "Support" [label="communicate hold"]
"Decision review" -> "Retrospective" [label="inspect process"]
"Retrospective" -> "Next review" [label="verify action"]
```

## Worked example

In a separate twenty-minute retrospective, spend four minutes writing observations privately, six grouping similar ones, five selecting a process change and five assigning the check. A late test covered revisions changed before opening but missed revisions changed after display. Replace “test more” with a reader-engineer commitment to supply two named reproducible traces by working day three. On day five the driver checks the traces and a researcher supplies a classification audit.

The exercise validates the meeting record. Remove the second trace to see why an owner marking a task done is insufficient.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
from dataclasses import dataclass, replace

@dataclass(frozen=True)
class Action:
    owner: str
    due: int
    required: frozenset
    evidence: frozenset

def inspect(agenda, approvers, actions, day):
    if sum(agenda)!=30 or min(agenda)<=0 or len(approvers)!=1 or not approvers[0]:
        raise ValueError("repair agenda or authority")
    pending = []
    for row in actions:
        if not row.owner.strip() or row.due<1 or not row.required:
            raise ValueError("incomplete commitment")
        missing = row.required-row.evidence
        if missing:
            status = "late" if day>row.due else "open"
            pending.append((row.owner,status,sorted(missing)))
    return pending

agenda = [5,8,7,5,5]
owners = ["study lead"]
traces = frozenset(["before open","after display"])
test = Action("reader engineer",3,traces,frozenset(["before open"]))
audit = Action("researcher",5,frozenset(["audit"]),frozenset())
print(inspect(agenda,owners,[test,audit],5))
assert inspect(agenda,owners,[test],3)[0][1]=="open"
assert inspect(agenda,owners,[test],4)[0][1]=="late"
done = [replace(test,evidence=traces),replace(audit,evidence=audit.required)]
assert inspect(agenda,owners,done,5)==[]
for people in [[],owners+["second lead"]]:
    try:
        inspect(agenda,people,done,5)
    except ValueError as error:
        print(error)
    else:
        raise AssertionError("ambiguous decision owner")
```

```text
[('reader engineer', 'late', ['after display']), ('researcher', 'open', ['audit'])]
repair agenda or authority
repair agenda or authority
```

## Reading the result

The day-five report distinguishes an overdue trace from an audit still due that day. The driver should surface the blocker and renegotiate scope or timing explicitly. The completed record shows only that the evidence labels exist. A human reviewer still checks the traces, definitions and privacy constraints.

A retrospective can expose a process gap without blaming the person who wrote a test. Ask which requirement would have made the missing transition visible during design. Add that transition to the acceptance checklist and verify it in the next review. Delete the temporary script after use.

## Interview questions

### Why specify one approver?

Contributors can disagree. A named person resolves the trade-off and records dissent within the safety constraints.

### What if the team needs another week?

Record the missing evidence, its owner and a revised review date. The current hold stays in effect.

### How do you know the retrospective helped?

Check whether the next candidate includes both revision transitions before review and whether they catch a known regression. Attendance and ticket counts alone cannot establish improvement.

## Revision

Separate investment decisions from process improvement. Budget time for dissent, assign an owner and due date, then check evidence before reopening a decision.
