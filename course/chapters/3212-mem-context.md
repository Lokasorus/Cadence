{"id": "mem-context", "p": "ai", "g": "Agentic AI", "title": "Context engineering", "level": "Advanced", "tags": ["Choose what the next model call should actually see", "Memory"], "prerequisites": "Token budgets, retrieval and short-term memory", "related": ["mem-short", "mem-summary", "prompt-context"], "sources": {"CP-Algorithms · Knapsack problem": "https://cp-algorithms.com/dynamic_programming/knapsack.html", "Anthropic · Effective context engineering": "https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents", "LangChain · Context engineering in agents": "https://docs.langchain.com/oss/python/langchain/context-engineering", "Liu et al. · Lost in the Middle": "https://arxiv.org/abs/2307.03172"}, "date": "2027-01-01", "module": "Memory"}

## Choose what the next model call should actually see

A tutor has access to the entire conversation, the learner's preferences, several retrieved documents and a set of tools. Sending everything can waste the context window and make relevant facts harder to locate. Omitting a current correction or a required source can be worse. Context engineering is the design of the information presented to a model for one particular decision.

Start with the task and the decision the model must make now. Reserve room for the answer and any required formatting. Include mandatory instructions, the current request and necessary evidence. Use the remaining space for relevant optional material. Treat retrieved passages as data with source identities. The application continues to enforce tool permissions regardless of what the prompt contains.

## Model selection as a budget problem

Suppose each optional memory has a measured token cost and an estimated usefulness. A greedy policy might choose the highest-scoring item first and leave too little room for two shorter, complementary items. With independent values and a modest integer budget, the zero-one knapsack algorithm finds the combination with the largest total value.

Let D(i,b) be the best value using the first i items within budget b. For an item of cost c and value v that fits, compare skipping it with taking it once.

```math
D(i,b)=\max\{D(i-1,b),v_i+D(i-1,b-c_i)\}
```

The assumptions are deliberately simplified. Two passages may repeat the same fact or require one another to make sense. Group dependent evidence and remove duplicates before allocating remaining space.

```dot
"Model limit" -> "Reserve output"
"Reserve output" -> "Fit mandatory facts"
"Fit mandatory facts" -> "Allocate optional memory"
"Candidate costs and values" -> "Allocate optional memory"
"Allocate optional memory" -> "Assemble and remeasure"
```

## Worked example

The model budget is 100 units. Reserve twenty for the reply and fifty for required inputs. A long history item costs 25 and scores nine. Two short items cost fifteen each and score six and five. Compare the best feasible subset with the single most valuable item.

## Implementation

Save as `mem-context.py` and run `python mem-context.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Item:
    key: str
    cost: int
    value: int

def select(limit, output, required, optional):
    if min(limit, output, required) < 0:
        raise ValueError("invalid budget")
    room = limit - output - required
    if room < 0:
        raise ValueError("required context exceeds limit")
    dp = [(0, ()) for _ in range(room+1)]
    for item in optional:
        if item.cost <= 0:
            raise ValueError("invalid cost")
        for b in range(room, item.cost-1, -1):
            score, keys = dp[b-item.cost]
            if score + item.value > dp[b][0]:
                dp[b] = (score + item.value, keys + (item.key,))
    return dp[room]

options = [Item("old history", 25, 9), Item("example", 15, 6),
           Item("preference", 15, 5)]
print(select(100, 20, 50, options))
print(select(95, 20, 50, options))
assert select(70, 20, 50, options) == (0, ())
try:
    select(65, 20, 50, options)
except ValueError as error:
    print(error)
assert select(100, 0, 0, [Item("one", 10, 3)]) == (3, ("one",))
```

```text
(11, ('example', 'preference'))
(9, ('old history',))
required context exceeds limit
```

## Reading the result

The first query has thirty units for optional material. The two smaller items score eleven, beating nine for the longer item. Reducing the limit by five leaves 25 units, so the long item wins. The program iterates capacity downwards. An ascending traversal could use an item again during the same pass, effectively copying one memory into the prompt several times.

For N items and capacity B, the algorithm considers O(NB) transitions. Storing complete tuples for reconstruction adds copying and memory overhead. Large token windows often call for coarser units, candidate filtering or another approximate selection method. The values here are illustrative and omit ordering effects.

## Test the assembled context

Measure the final rendered request with the actual tokenizer, chat template and tool schemas. Test what happens when essential evidence appears at different positions. Compare answers with and without optional memory on the same tasks. If required inputs cannot fit, shorten the task or choose a documented compression strategy that preserves mandatory facts.

## Interview questions

### Can more context reduce answer quality?

Irrelevant passages can compete with the relevant evidence. Long-context evaluation should vary distractors and evidence position while holding the correct answer fixed.

### Why reserve output tokens first?

Many serving configurations enforce a combined limit on prompt and generation. Filling the entire allowance with inputs can truncate the answer or cause a rejected request.

### How would you handle two nearly identical memories?

Cluster or deduplicate them before scoring. Independent additive values can overestimate the benefit of repeated information.

## Revision

Determine the next decision, reserve mandatory space and choose optional context under a measured budget. Recheck the final request and evaluate whether added memories actually improve answers.
