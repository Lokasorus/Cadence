{"id": "agentprod-cost", "p": "ai", "g": "Agentic AI", "title": "Cost", "level": "Advanced", "tags": ["Reserve a run budget before launching sibling calls", "Production"], "prerequisites": "Token usage, reservations and parallel work", "related": ["ai-cost", "multi-delegation", "agentprod-tool-eval"], "sources": {"Anthropic · Writing effective tools for agents": "https://www.anthropic.com/engineering/writing-tools-for-agents", "Anthropic · Building a multi-agent research system": "https://www.anthropic.com/engineering/multi-agent-research-system", "Anthropic · Effective context engineering": "https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents"}, "date": "2027-01-01", "module": "Production"}

## Reserve a run budget before launching sibling calls

Two specialists start with a shared budget of 100 credits. Each sees 100 remaining and estimates a maximum charge of 70. Independent checks approve both calls, creating a possible charge of 140. An agent budget must account for requests in flight as well as settled usage.

Price a call using approved input bounds, maximum output, fixed fees and any separately billed resources. Count repeated context and tool outputs included in later calls. Use integer billing units or decimal arithmetic and version the rate table. Provider rounding and cached input discounts should be applied according to the actual contract.

## Distinguish reservations from charges

Available funds equal the original allocation minus settled charges and outstanding reservations. Admission reserves a conservative maximum atomically. A receipt converts the reservation to actual usage and releases the difference. If the outcome is unknown, retain the hold until reconciliation. A timeout does not prove the provider performed no work.

Every reservation needs an identity that survives retries. The ledger should reject a second settlement with a different cost and treat the same receipt as a duplicate. Production accounting needs durable storage and coordination across all workers sharing the budget.

```dot
"run allocation" -> "reserve maximum"
"reserve maximum" -> "dispatch" [label="fits"]
"reserve maximum" -> "defer" [label="short"]
"dispatch" -> "receipt" -> "settle and release"
"dispatch" -> "hold" [label="unknown"]
```

## Worked example

Use illustrative credits, with one per input unit, three per generated unit and a fixed five-credit tool fee. Call A reserves 70, then settles at 40. B requires 50, so it can begin only after A settles. Its missing receipt remains outstanding until a later reconciliation.

## Implementation

Save as `agentprod-cost.py` and run `python agentprod-cost.py` with Python 3.11 or newer.

```python
class Budget:
    def __init__(self, cap):
        self.free = self.cap = cap
        self.holds, self.paid = {}, {}

    def reserve(self, key, inputs, max_output):
        if key in self.holds or key in self.paid:
            raise ValueError("existing request")
        if min(inputs, max_output) < 0:
            raise ValueError("negative usage")
        amount = inputs + 3 * max_output + 5
        if amount > self.free:
            return False
        self.free -= amount
        self.holds[key] = amount
        return True

    def settle(self, key, charge):
        if key in self.paid:
            if self.paid[key] != charge:
                raise ValueError("receipt conflict")
            return
        if not 0 <= charge <= self.holds[key]:
            raise ValueError("reconcile manually")
        self.free += self.holds.pop(key) - charge
        self.paid[key] = charge
        assert self.cap == self.free + sum(self.holds.values()) + sum(self.paid.values())

b = Budget(100)
assert b.reserve("A", 20, 15)
assert not b.reserve("B", 15, 10)
print("free before receipt", b.free)
b.settle("A", 40)
assert b.reserve("B", 15, 10)
print("unknown outcome", b.free, b.holds)
b.settle("B", 35)
b.settle("B", 35)
assert b.free == 25
print("free after settlement", b.free)
```

```text
free before receipt 30
unknown outcome 10 {'B': 50}
free after settlement 25
```

## Reading the result

A returns 30 unused credits and the available amount rises to 60. B temporarily reduces it to 10. Its final charge releases 15. Replaying the receipt leaves 25 available. The conservation assertion checks that funds did not appear or disappear during settlement.

This single-threaded ledger serializes operations by construction. A distributed implementation needs transactional conditional debits, unique request keys and a reconciliation process for charges beyond estimates. The audit sum scans the ledger. Maintain incremental totals and periodically reconcile against raw receipts at scale.

## Interview questions

### Why budget maximum output instead of expected output?

An expected value is useful for planning but cannot enforce a hard cap during simultaneous long generations.

### Should a failed call cost zero?

Only when the billing evidence confirms it. Input processing and partial output may already have incurred charges.

### How do you compare two agent architectures?

Measure total settled cost per accepted outcome on matched cases. Include retries, evaluation calls, tools and failed runs in the numerator.

## Revision

Reserve before dispatch, retain unresolved holds and reconcile each logical charge once against an explicit rate policy.
