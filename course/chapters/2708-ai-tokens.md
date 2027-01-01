{"id": "ai-tokens", "p": "ai", "g": "Generative AI", "title": "Tokens", "level": "Intermediate", "tags": ["Reconcile logical tasks with per-attempt token usage", "Production"], "prerequisites": "Tokenization, conversation templates and output budgets", "related": ["llm-tokens", "llm-window", "ai-limits"], "sources": {"Hugging Face · Chat templates": "https://huggingface.co/docs/transformers/en/chat_templating", "Hugging Face · Generation": "https://huggingface.co/docs/transformers/en/main_classes/text_generation", "OpenAI API · Cost optimization": "https://platform.openai.com/docs/guides/cost-optimization"}, "date": "2027-01-01", "module": "Production"}

## Reconcile logical tasks with per-attempt token usage

An application records one successful answer, but the provider usage report shows twice the expected input. A first attempt may have generated a tool request and a second call may have sent the full conversation plus the tool result. The visible answer alone cannot explain the cost. A production usage ledger must distinguish the user's task from the individual model calls and retries that served it.

## Estimate before and reconcile after

A local estimate helps enforce a context window and reserve capacity. It should include stable instructions, role markers, history, retrieved documents, tool definitions and any current results. The requested output cap is a bound on generation, not necessarily the final observed usage. A completed provider response can supply authoritative counts under that provider's accounting rules.

Record one row per distinct attempt with a request identifier, model revision, input tokens, output tokens and relevant breakdowns. Some APIs include cached input inside total input, or reasoning tokens inside total output. Confirm the documented definition before adding categories. Define a canonical internal representation and normalize each provider into it.

## Track incomplete observations

A broken stream may never send its usage footer. Missing usage means unknown. Substituting zero quietly undercounts failures. Keep an unresolved status, reconcile later when permitted and distinguish estimates from confirmed totals. Do not count a replay of the same usage event as another attempt.

```dot
"User task T" -> "Attempt 1 tool call"
"User task T" -> "Attempt 2 final text"
"Attempt 1 tool call" -> "Unique usage rows"
"Attempt 2 final text" -> "Unique usage rows"
"Unique usage rows" -> "Known totals and gaps"
```

## Worked example

Define an internal contract where cached input is part of total input and auxiliary output is part of total output. Attempt A uses 100 input and 12 output tokens. Attempt B uses 160 input, including 80 cached tokens, and 30 output, including ten auxiliary tokens. Receive B twice and record an unfinished third attempt separately.

## Implementation

Save as `ai-tokens.py` and run `python ai-tokens.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Usage:
    inputs: int
    outputs: int
    cached: int = 0
    auxiliary: int = 0

ledger = {}
def record(attempt, row):
    if row is not None:
        fields = (row.inputs, row.outputs, row.cached, row.auxiliary)
        if any(type(x) is not int or x < 0 for x in fields):
            raise ValueError("invalid count")
        if row.cached > row.inputs or row.auxiliary > row.outputs:
            raise ValueError("impossible breakdown")
    previous = ledger.get(attempt)
    if previous is not None and previous != row:
        raise ValueError("conflicting final usage")
    ledger[attempt] = row

def totals():
    known = [x for x in ledger.values() if x is not None]
    return {"input": sum(x.inputs for x in known),
            "uncached": sum(x.inputs-x.cached for x in known),
            "output": sum(x.outputs for x in known),
            "visible": sum(x.outputs-x.auxiliary for x in known),
            "unknown_attempts": sum(x is None for x in ledger.values())}

record("A", Usage(100, 12))
for _ in range(2):
    record("B", Usage(160, 30, 80, 10))
record("C", None)
print(totals())
assert totals()["input"] == 260 and totals()["output"] == 42
record("C", Usage(40, 0))
print(totals())
assert totals()["unknown_attempts"] == 0
```

```text
{'input': 260, 'uncached': 180, 'output': 42, 'visible': 32, 'unknown_attempts': 1}
{'input': 300, 'uncached': 220, 'output': 42, 'visible': 32, 'unknown_attempts': 0}
```

## Reading the result

The first report has 260 total input tokens. Adding another 80 cached tokens would double-count them. Output totals 42 tokens, of which 32 are visible under this example's two-category contract. Attempt C initially contributes no known quantity but is shown as unresolved. After reconciliation its 40 input tokens are included once.

The ledger key is an attempt ID in this single-task program. In a shared system include provider and account scope and associate attempts with a logical request ID. Store counts without retaining raw prompt text by default. Add a unique database constraint and transactional conflict handling so concurrent delivery cannot duplicate the same event.

## Detect unexpected growth

Graph input length by stage, prompt revision and model. Compare a fixed set of representative requests before and after template or retrieval changes. A tool loop can repeatedly resend earlier results, causing input totals to grow even when each individual output is small. Bound history and compact large observations while preserving necessary facts.

## Interview questions

### Why can a short answer have high usage?

Long instructions, retrieved passages and repeated tool calls can dominate the visible text. Inspect the per-attempt breakdown before blaming the final response length.

### Does cached input disappear from the context window?

A billing or computation optimization does not by itself remove the corresponding positions from the model input. Use the model's actual window accounting rules.

### How should an ingestion service handle a conflicting final event?

Preserve the original observation, flag the mismatch and reconcile against a trusted record. Silently summing or overwriting conflicting final counts makes auditing difficult.

## Revision

Estimate the complete serialized input, record distinct attempts and normalize inclusive subtotals. Keep missing usage visible until reconciled.
