{"id": "tool-selection", "p": "ai", "g": "Agentic AI", "title": "Selection", "level": "Intermediate", "tags": ["Choose a tool only when the request supplies enough evidence", "Tools"], "prerequisites": "Classification, tool definitions and evaluation", "related": ["tool-definitions", "agent-decisions", "prompt-eval"], "sources": {"Anthropic · Writing effective tools for agents": "https://www.anthropic.com/engineering/writing-tools-for-agents", "Anthropic · Demystifying evals for AI agents": "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents", "LangChain · Tools": "https://docs.langchain.com/oss/python/langchain/tools"}, "date": "2027-01-01", "module": "Tools"}

## Choose a tool only when the request supplies enough evidence

A tutor can search lesson titles, retrieve a saved note or answer a general concept question. “Explain a queue” can be answered from a lesson already in context. “Find my queue note” needs a personal lookup. “Find queues” could refer to either source. A router should have a way to ask which one the learner meant.

Tool selection is a decision over candidate operations, including the decision to use no tool. The model typically sees the current request, a selected set of tool descriptions and possibly recent context. Related descriptions can overlap. Adding another search tool can reduce accuracy even when the new handler is correct, because the decision boundary has changed.

## Build a labeled selection test

Give each example an acceptable route or set of routes. Include straightforward positives, requests that require clarification, queries that need no operation and cases where the desired operation is unavailable. Evaluate the selected operation before running any handler. An incorrect choice should not be hidden by a plausible final response.

This project uses a transparent word-overlap rule as a baseline. Each descriptor has a small set of cue words. A tie or weak score leads to clarification. A threshold trades coverage against incorrect routing. The cue words are manually chosen for a teaching corpus. They have no claim to represent arbitrary user language.

```dot
"User intent" -> "Available operations"
"Available operations" -> "Score candidates"
"Score candidates" -> "Unique strong match"
"Score candidates" -> "Clarify ambiguity"
"Score candidates" -> "Answer from context"
"Unique strong match" -> "Validate arguments"
```

## Worked example

Use two read-only operations. Titles is favored by lesson or catalog. Notes is favored by saved or note. Both match find. Evaluate six requests at two thresholds and include a mixed request mentioning both sources. Count wrong tool uses separately from unnecessary questions.

## Implementation

Save as `tool-selection.py` and run `python tool-selection.py` with Python 3.11 or newer.

```python
import re

cues = {"titles": {"find", "lesson", "catalog"},
        "notes": {"find", "note", "saved"}}

def route(text, threshold):
    tokens = set(re.findall("[a-z]+", text.lower()))
    if "explain" in tokens and tokens.isdisjoint(set.union(*cues.values())):
        return "answer"
    scores = {tool: len(tokens & words) for tool, words in cues.items()}
    best = max(scores.values())
    leaders = [name for name, value in scores.items() if value == best]
    if best < threshold or len(leaders) != 1:
        return "ask"
    return leaders[0]

cases = [("find queue lesson", "titles"),
         ("saved graphs", "notes"),
         ("find queues", "ask"),
         ("explain stacks", "answer"),
         ("find lesson note", "ask"),
         ("note the difference", "answer")]

def evaluate(cutoff):
    predictions = [route(text, cutoff) for text, _ in cases]
    wrong_calls = extra_questions = correct = 0
    for predicted, (_, expected) in zip(predictions, cases):
        correct += int(predicted == expected)
        wrong_calls += int(predicted in cues and predicted != expected)
        extra_questions += int(predicted == "ask" and expected != "ask")
    print(cutoff, predictions)
    return correct, wrong_calls, extra_questions

print(evaluate(1))
print(evaluate(2))
assert route("find queues", 1) == "ask"
assert route("find saved note", 2) == "notes"
```

```text
1 ['titles', 'notes', 'ask', 'answer', 'ask', 'notes']
(5, 1, 0)
2 ['titles', 'ask', 'ask', 'answer', 'ask', 'ask']
(4, 0, 2)
```

## Reading the result

At threshold one, the word note in the last request triggers an unnecessary personal lookup. Here it is a verb. At threshold two that mistake becomes a clarification, but the short request “saved graphs” also loses its correct route. Raising the threshold reduces wrong calls while increasing the number of interruptions. The six labels expose this trade-off more clearly than a single accuracy score.

The approach builds a token set once and compares it with each descriptor. With many tools, retrieve a small candidate set using a separate semantic index and measure whether the correct operation survives that filtering. If the right tool never reaches the selector, improving its prompt will not recover the lost option.

## Evaluate a learned selector

Replace the rule with a model that receives the same candidate descriptions. Freeze a held-out set of phrasing variants, measure route accuracy by operation and inspect confusion between personal and public searches. Keep permission checks in the runtime. Correctly interpreting an intent still leaves argument and access validation to do.

## Interview questions

### Why include a no-tool class?

Some requests are answerable from available context. Calling another service adds latency and can disclose information unnecessarily.

### What should happen when two operations are genuinely required?

Represent the request as a multi-step task. Plan the calls and their dependencies instead of forcing a single winning label.

### How do you identify a description problem?

Inspect a confusion matrix and the requests behind the most frequent pair of errors. Clarify the differing resources and exclusions, then rerun the same held-out cases.

## Revision

Include direct answers and clarification in the action space. Evaluate retrieval of candidates, selection errors, unnecessary calls and interruptions separately.
