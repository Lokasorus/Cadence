{"id": "multi-delegation", "p": "ai", "g": "Agentic AI", "title": "Delegation", "level": "Intermediate", "tags": ["Delegate a bounded assignment without lending every permission", "Multi-agent"], "prerequisites": "Tool permissions and worker capabilities", "related": ["multi-communication", "pattern-hierarchy", "tool-permissions"], "sources": {"LangChain · Subagents": "https://docs.langchain.com/oss/python/langchain/multi-agent/subagents", "OpenAI Agents SDK · Handoffs": "https://openai.github.io/openai-agents-python/handoffs/", "OWASP · Authorization guidance": "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html"}, "date": "2027-01-01", "module": "Multi-agent"}

## Delegate a bounded assignment without lending every permission

A writing assistant asks a specialist to check citations. That is a delegation when the parent remains responsible for the final text and the specialist returns a result. A conversational handoff can instead transfer responsibility for the next turn. Choose the relationship deliberately because it determines who sees user input and who must close the task.

A useful assignment describes the objective, allowed evidence, required output, cost allowance and failure signal. “Check the report” leaves the worker to guess whether it can browse, edit or publish. “Find the page containing claim C in these two documents and return its locator” defines a verifiable stopping point.

## Compute the effective grant

The parent has rights from the current user. The worker has a capability set determined by its deployment. The assignment requires a third set. Issue only operations necessary for the assignment that both parties are allowed to use. If the intersection lacks a required operation, decline before the worker starts.

Delegating a budget also changes the parent's ability to launch siblings. Reserve units before dispatch so two workers cannot each assume the same balance remains available. Settlement returns only unused units. Timeouts require evidence about consumption before refund.

```dot
"parent rights" -> "grant check"
"worker rights" -> "grant check"
"assignment needs" -> "grant check"
"grant check" -> "reserve units" -> "worker" -> "settle once"
"grant check" -> "decline"
```

## Worked example

The parent can read and publish. A reviewer can read and annotate. The only common operation is reading. The example reserves three of five units for a citation search and exercises both an unauthorized publication request and an overcommitted sibling.

## Implementation

Save as `multi-delegation.py` and run `python multi-delegation.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Assignment:
    operations: frozenset
    pages: tuple
    limit: int

class Dispatcher:
    def __init__(self, balance, rights):
        self.free, self.rights = balance, rights
        self.active, self.closed = {}, set()

    def grant(self, key, worker, needs, pages, units):
        if key in self.active or key in self.closed:
            raise ValueError("duplicate")
        if not needs <= self.rights & worker:
            raise PermissionError("missing capability")
        if not 0 < units <= self.free:
            raise ValueError("insufficient budget")
        job = Assignment(frozenset(needs), tuple(pages), units)
        self.free -= units
        self.active[key] = job
        return job

    def settle(self, key, used):
        job = self.active[key]
        if not 0 <= used <= job.limit:
            raise ValueError("bad meter")
        self.free += job.limit - used
        del self.active[key]
        self.closed.add(key)

d = Dispatcher(5, {"read", "publish"})
reviewer = {"read", "annotate"}
a = d.grant("A", reviewer, {"read"}, ["intro", "queues"], 3)
assert a.operations == {"read"} and d.free == 2
for op, n in [("publish", 1), ("read", 3)]:
    try:
        d.grant("B", reviewer, {op}, ["index"], n)
    except (PermissionError, ValueError) as e:
        print(e)
    else:
        raise AssertionError()
hit = next((i for i, page in enumerate(a.pages[:a.limit], 1)
            if "queues" in page), None)
d.settle("A", hit or min(len(a.pages), a.limit))
assert d.free == 3 and not d.active
print("page", hit, "remaining", d.free)
```

```text
missing capability
insufficient budget
page 2 remaining 3
```

## Reading the result

The worker reads two pages, so settlement refunds one unit. Failed grants never change the balance. A second settlement finds no active assignment. This models a trusted dispatcher and meter. In production the gateway must enforce the issued scope and meter actual reads because a worker can ignore instructions.

A tuple of supplied pages minimizes access in the demonstration. For documents with changing permissions use scoped, expiring references and authorize each fetch. The parent should also validate that the cited page supports the claim before using it.

## Interview questions

### When is delegation counterproductive?

If the evidence is already short and the parent can verify it directly, transmitting context and reconciling answers may cost more than the work.

### Why reserve before dispatch?

Concurrent workers can otherwise spend the same remaining balance. A durable ledger needs an atomic conditional reservation.

### Who owns an incomplete answer?

Under this contract the parent decides whether to ask for more evidence, disclose the gap or abandon the claim. The worker reports what it verified.

## Revision

Delegate a measurable objective, intersect permissions and account for capacity across all outstanding assignments.
