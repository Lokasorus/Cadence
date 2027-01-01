{"id": "capstone-workflow", "p": "ai", "g": "Agentic AI", "title": "Software development workflow", "level": "Advanced", "tags": ["Coordinate review and test evidence for the exact code revision", "Projects"], "prerequisites": "Review state, build evidence and approval gates", "related": ["capstone-review", "agentprod-approval", "multi-supervisors"], "sources": {"GitHub Docs · Pull request reviews": "https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/about-pull-request-reviews", "LangGraph · Persistence and durable execution": "https://docs.langchain.com/oss/python/langgraph/durable-execution", "Temporal · Workflow definition": "https://docs.temporal.io/workflow-definition"}, "date": "2027-01-01", "module": "Projects"}

## Coordinate review and test evidence for the exact code revision

A development assistant receives a change request, runs local checks and prepares a review summary. During review another edit arrives. A green test from yesterday and a human approval for the old revision must never combine into permission to release today's code.

Treat each candidate revision as a separate evidence bundle. The author proposes a change. A test worker runs trusted checks against the candidate. A reviewer evaluates the same change. A coordinator makes a readiness recommendation only after both conditions hold for the active revision. The example performs no repository mutation, network publication or deployment.

## Invalidate evidence at the right boundary

Every test receipt and review decision identifies the candidate. On a new candidate clear both statuses. Ignore delayed events for old candidates and record that they were stale. A later failure on the current candidate should block readiness even if a prior run passed. Real systems also need a per-check attempt sequence so a delayed older result cannot overwrite a newer result for the same revision.

A test worker should have permission to run a reviewed test suite in isolation. Keep credentials and deployment authority out of that worker. Store artifacts and logs under scoped access and give the coordinator a compact verdict.

```dot
"candidate revision" -> "trusted tests"
"candidate revision" -> "independent review"
"trusted tests" -> "match revision"
"independent review" -> "match revision"
"match revision" -> "ready for handoff"
"new edit" -> "invalidate evidence" -> "candidate revision"
```

## Worked example

The candidate is a small function computing total study minutes. The program calls two locally defined implementations against the same examples, including an empty session. Revision one drops the last entry. Revision two fixes it. We replay an old approval and an out-of-order test receipt against the second revision.

## Implementation

Save as `capstone-workflow.py` and run `python capstone-workflow.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

def first(values):
    return sum(values[:-1])

def second(values):
    return sum(values)

def check(fn):
    cases = [([],0), ([5],5), ([15,10],25)]
    return all(fn(items) == expected for items,expected in cases)

@dataclass
class Gate:
    revision: int = 0
    tested: bool = False
    approved: bool = False
    attempt: int = 0

    def edit(self, revision):
        if revision <= self.revision:
            raise ValueError("old candidate")
        self.revision = revision
        self.tested = self.approved = False
        self.attempt = 0

    def tests(self, revision, attempt, passed):
        if revision != self.revision or attempt <= self.attempt:
            return "stale"
        self.attempt = attempt
        self.tested = passed
        return "recorded"

    def review(self, revision, reviewer, approved):
        if revision != self.revision or reviewer != "maintainer":
            return "ignored"
        self.approved = approved
        return "recorded"

    def status(self):
        return "ready" if self.tested and self.approved else "hold"

gate = Gate()
gate.edit(1)
gate.tests(1,1,check(first))
gate.review(1,"maintainer",True)
assert gate.status() == "hold"
print(1, gate.status())
gate.edit(2)
gate.tests(2,2,check(second))
assert gate.review(1,"maintainer",True) == "ignored"
assert gate.tests(2,1,False) == "stale"
assert gate.review(2,"author",True) == "ignored"
print(2, gate.status())
gate.review(2,"maintainer",True)
assert gate.status() == "ready"
print(2, gate.status())
gate.tests(2,3,False)
assert gate.status() == "hold"
print("new failure", gate.status())
```

```text
1 hold
2 hold
2 ready
new failure hold
```

## Reading the result

The incorrect implementation passes the empty case but fails the one-item case. The first approval cannot override that failure. Editing resets the evidence. The second test receipt survives a delayed older receipt and a current maintainer decision finally produces readiness. A subsequent failure closes the gate again.

The fixture uses sequential revision numbers and trusted local identities. A deployment should obtain immutable commit IDs, authenticated check producers and review order from the repository service. Treat review withdrawal as a new decision and serialize conflicting updates. Confirm that the repository still points at the reviewed revision immediately before any authorized action.

## Interview questions

### Why include an empty input and one element?

A boundary case can expose a slicing error missed by a test focused on ordinary totals. An empty case alone would falsely pass the incorrect implementation.

### What if reruns alternate between passing and failing?

Investigate flaky behavior, preserve all attempts and apply an explicit reliability rule. Blind retries until green hide a defect.

### Should the agent merge automatically after readiness?

This project's authority ends at a recommendation. Any merge requires separately configured repository permissions and current policy checks.

## Revision

Bind every check and review to the candidate, invalidate obsolete evidence and distinguish a readiness recommendation from a release action.
