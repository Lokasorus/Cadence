{"id": "agent-autonomy", "p": "ai", "g": "Agentic AI", "title": "Autonomy", "level": "Intermediate", "tags": ["Set the limits of delegated decisions", "Foundations"], "prerequisites": "Policies, permissions and resource limits", "related": ["agent-intro", "agent-workflows", "checkpoint"], "sources": {"Anthropic · Building effective agents": "https://www.anthropic.com/engineering/building-effective-agents", "LangGraph · Interrupts": "https://docs.langchain.com/oss/python/langgraph/interrupts", "NIST · Risk management framework": "https://www.nist.gov/itl/ai-risk-management-framework"}, "date": "2027-01-01", "module": "Foundations"}

## Set the limits of delegated decisions

A learner tells a study assistant to organize tomorrow's work. That could mean listing overdue lessons, proposing an order, saving a draft or moving existing calendar events. Each step gives the assistant a different degree of discretion. The word “organize” alone does not establish which effects the learner wants.

Autonomy is the range of decisions a system can make without asking for further direction. It has several dimensions. A service might read hundreds of notes but never save a change. Another may save a single private draft with a strict size limit. A useful design names the resources, allowed operations, scope, budget and circumstances that require a human decision.

## Divide proposal from permission

Let a planner propose a typed action. Evaluate it against rules that come from the application and the user's delegation. An unknown operation must receive a clear refusal. An operation outside the scope cannot become valid simply because the model believes it would improve the outcome.

An approval is a decision about a particular effect. If the assistant changes a proposed draft into a new calendar entry, the original approval has a different meaning. Bind approval to the full proposal and its relevant version. Recheck that authority still exists at execution. A request for review should pause the action rather than quietly proceeding while the person reads.

```dot
"Proposed action" -> "Scope check"
"Scope check" -> "Decline"
"Scope check" -> "Budget check"
"Budget check" -> "Automatic read"
"Budget check" -> "Private draft"
"Budget check" -> "Await review"
```

## Worked example

Grant the assistant two automatic operations inside one notebook. Reads and private drafts are allowed. A new reminder needs review even when budget remains. Other notebooks are outside the delegation. Evaluate each proposal in order and record just the effects that were allowed automatically.

## Implementation

Save as `agent-autonomy.py` and run `python agent-autonomy.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Request:
    notebook: str
    operation: str
    topic: str

class Delegation:
    def __init__(self, notebook, remaining):
        self.notebook = notebook
        self.remaining = remaining
        self.effects = []

    def consider(self, request):
        if request.notebook != self.notebook:
            return "outside scope"
        if request.operation == "remind":
            return "review", request
        if request.operation not in {"read", "draft"}:
            return "unsupported"
        if self.remaining <= 0:
            return "limit"
        self.remaining -= 1
        if request.operation == "draft":
            self.effects.append(request)
        return "allowed"

policy = Delegation("revision", 2)
requests = [
    Request("revision", "read", "queues"),
    Request("revision", "remind", "queues"),
    Request("other", "draft", "graphs"),
    Request("revision", "draft", "stacks"),
    Request("revision", "read", "trees")
]
for proposal in requests:
    print(policy.consider(proposal))
assert policy.effects == [requests[3]]
assert policy.remaining == 0
assert policy.consider(Request("revision", "erase", "all")) == "unsupported"
```

```text
allowed
('review', Request(notebook='revision', operation='remind', topic='queues'))
outside scope
allowed
limit
```

## Reading the result

The read consumes one automatic operation. The reminder returns the exact request for review. It does not create a reminder or consume automatic authority. The out-of-scope draft also has no effect. The private stacks draft uses the last operation. A later read stops at the limit.

This program represents a draft by appending to a local list. It does not implement a human approval service. A deployed system would persist pending reviews separately, expire them and reject changed proposals. The review queue needs its own limit, since exhausting the user's attention can be costly even when no write occurs.

## Calibrate the boundary

Start with a narrow task and observe how often reviewers accept, alter or decline the proposals. Investigate the consequences of a mistaken approval and the cost of an unnecessary interruption separately. Reversible effects may permit a wider scope if the user explicitly delegates them. Actions involving other people require more careful confirmation and clear previews.

## Interview questions

### Can model confidence substitute for approval?

Confidence estimates concern a prediction. Permission depends on the user's delegation and the proposed effect. Even a perfectly accurate prediction can be outside that scope.

### Why budget reads as well as changes?

Reads consume computation, may expose sensitive information to downstream processing and can repeat indefinitely. Limits protect both resources and privacy.

### How do you make a review request useful?

Show the affected resource, exact change, relevant alternatives and whether the action can be undone. Allow the reviewer to reject or edit it, then validate the resulting proposal again.

## Revision

Define the delegated scope before planning. Apply deterministic checks to each proposal, separate review from execution and count the resources the assistant consumes.
