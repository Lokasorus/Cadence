{"id": "ai-cost", "p": "ai", "g": "Generative AI", "title": "Cost", "level": "Intermediate", "tags": ["Measure the cost of a successful task across every attempt", "Production"], "prerequisites": "Token accounting, ratios and decimal arithmetic", "related": ["ai-tokens", "ai-routing", "llm-evaluation"], "sources": {"OpenAI API · Cost optimization": "https://platform.openai.com/docs/guides/cost-optimization", "OpenAI API · Rate limits": "https://platform.openai.com/docs/guides/rate-limits"}, "date": "2027-01-01", "module": "Production"}

## Measure the cost of a successful task across every attempt

A larger model costs more per token but answers a difficult question in one attempt. A smaller model generates an invalid draft, retries and then escalates. Comparing only the listed input price can recommend the more expensive workflow. Use the user's completed task as the unit of analysis and retain the attempts that consumed resources even when the task failed.

## Define a cost model

Suppose a hypothetical service charges different rates for uncached input, cached input and output. Let I include C cached tokens, O be total output tokens and the three rates be prices per million tokens. Add separate charges for retrieval or tools only when their accounting contract requires it. A task can have several model calls.

```math
\operatorname{cost}=\sum_a\frac{(I_a-C_a)r_i+C_ar_c+O_ar_o}{10^6}+\operatorname{extras}
```

A cached token appears once at its cached rate under this contract. The formula assumes all usage has already been reconciled and all prices use the same currency and time period. Real pricing can include request tiers, minimums, duration or separate modalities. Store the price-table revision with the calculation. The following figures are fictional arithmetic inputs.

## Choose a denominator that reflects value

Mean cost per submitted request helps forecast total spend. Cost per successful task divides all relevant spend by the number of successful outcomes. Including failed attempts makes quality and cost visible together. If a system has no successes this ratio is undefined. Report failure volume separately.

```dot
"Task A, one call" -> "Attempt ledger"
"Task B, two calls" -> "Attempt ledger"
"Task C, failed" -> "Attempt ledger"
"Attempt ledger" -> "Apply revision rates"
"Apply revision rates" -> "Total per success"
```

## Worked example

Use a price of two units per million uncached input tokens, half a unit for cached input and eight units for output. A first request has 1,000 input tokens including 400 cached, and 200 output tokens. Its component charges are 0.0012, 0.0002 and 0.0016. Include a second task with two attempts and a third with no successful answer.

## Implementation

Save as `ai-cost.py` and run `python ai-cost.py` with Python 3.11 or newer.

```python
from decimal import Decimal as D

rates = (D("2"), D("0.5"), D("8"))
def cost(inputs, cached, outputs):
    if not 0 <= cached <= inputs or outputs < 0:
        raise ValueError("invalid usage")
    i, c, o = rates
    return ((inputs-cached)*i + cached*c + outputs*o) / D(1_000_000)

tasks = {
    "A": (True, [(1000, 400, 200)]),
    "B": (True, [(500, 0, 100), (700, 500, 150)]),
    "C": (False, [(800, 0, 0)])}

def report(tasks):
    total = sum((cost(*row) for ok, rows in tasks.values() for row in rows), D(0))
    successes = sum(ok for ok, rows in tasks.values())
    return total, total / successes if successes else None

total, per_success = report(tasks)
print(f"total {total:.6f}")
print(f"per submission {total/len(tasks):.6f}")
print(f"per success {per_success:.6f}")
assert cost(1000, 400, 200) == D(".003")
assert total == D(".00825") and per_success == D(".004125")
assert report({"C": tasks["C"]})[1] is None
```

```text
total 0.008250
per submission 0.002750
per success 0.004125
```

## Reading the result

The second task costs 0.0018 plus 0.00185. The failed third task still consumes 0.0016 in input. Dividing the total by three gives 0.00275 per submission, while dividing by two successes gives 0.004125. The Decimal constructor uses strings for fractional rates to avoid importing binary floating-point approximations. Round at the agreed accounting boundary.

## Find meaningful optimizations

Separate fixed instructions, retrieved evidence, repeated context, output and external calls. Reduce redundant passages before cutting necessary evidence. Track any change in unsupported claims and retries. A shorter output cap can reduce cost per attempt while increasing truncated answers and total retries.

For a self-hosted model the cost structure changes. Allocate serving hardware, idle capacity, storage and operating overhead over actual successful demand. Report utilization assumptions and peak requirements separately from the token-based exercise.

## Interview questions

### Why include failed attempts in the numerator?

They consumed resources needed to serve the workload. Removing them makes an unreliable route appear artificially inexpensive.

### How should missing usage affect the report?

Publish known spend and the number of unresolved attempts. Clearly separate estimates from final totals and update the ledger after reconciliation.

### When is caching economically helpful?

Expected savings on reusable work must exceed lookup, storage, invalidation and review costs while meeting accuracy and privacy constraints. Measure correct reuse instead of counting every hit as a saving.

## Revision

Version the rates, charge each usage category once and aggregate every attempt. Compare cost per successful task alongside quality and latency.
