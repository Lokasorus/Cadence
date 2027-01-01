{"id": "prompt-chain", "p": "ai", "g": "Generative AI", "title": "Chaining", "level": "Intermediate", "tags": ["Connect prompts with a verified intermediate record", "Prompting"], "prerequisites": "Task decomposition, prompt templates and source checking", "related": ["prompt-decompose", "prompt-context", "llm-structured"], "sources": {"Anthropic · Building effective AI agents": "https://www.anthropic.com/engineering/building-effective-agents", "Zhou et al. · Least-to-most prompting": "https://arxiv.org/abs/2205.10625"}, "date": "2027-01-01", "module": "Prompting"}

## Connect prompts with a verified intermediate record

A study group wants a single sentence summarizing what changed in a course announcement. One model call could read the announcement and write a summary. That is difficult to debug when the summary invents a date. A chain can first extract the effective change and a supporting excerpt, verify both against the source, then ask a second stage to phrase the result.

A prompt chain is a workflow in which an earlier result becomes part of a later request. The application controls stage order and decides which outputs may advance. A decomposition can remain a conceptual plan. A chain commits to actual data movement and error handling between stages.

## Minimize the handoff between steps

Carry stable facts such as document identity through trusted code. Ask the extraction stage only for fields it must infer. Validate their types and support, then construct a fresh second prompt from approved fields. Copying the entire transcript can transfer irrelevant instructions or discarded drafts. For a fixed sentence format, deterministic rendering may be more appropriate than another generation call.

A chain adds latency. If two sequential stages take 400 and 600 milliseconds and validation takes 20, a successful path takes roughly 1,020 milliseconds before transport overhead. An early rejection can save the cost of the second call. Log stage names, outcomes and times without retaining sensitive source text by default.

```dot
"Announcement" -> "Extract change"
"Extract change" -> "Check quoted line"
"Check quoted line" -> "Review" [label="fails"]
"Check quoted line" -> "Summarize" [label="passes"]
"Summarize" -> "Verify final date"
```

## Worked example

The source lists two facts, an old and a revised submission date. An excerpt can appear verbatim in the source and still refer to the wrong date. Require the revised field, then check the final sentence independently. Model the two generation stages with injectable functions. The call trace makes it possible to test that an invalid extraction never reaches the writer.

## Implementation

Save as `prompt-chain.py` and run `python prompt-chain.py` with Python 3.11 or newer.

```python
import json
from datetime import date

source = "Old deadline 2027-03-02\nRevised deadline 2027-03-05"

def chain(document, extract, write, trace):
    trace.append("extract")
    raw = extract("Return revised date and its full line as JSON.", document)
    fact = json.loads(raw)
    if type(fact) is not dict or set(fact) != {"date", "line"}:
        raise ValueError("fields")
    day = fact["date"]
    if type(day) is not str or date.fromisoformat(day).isoformat() != day:
        raise ValueError("date")
    evidence = "Revised deadline " + day
    if fact["line"] != evidence or evidence not in document.splitlines():
        raise ValueError("unsupported revision")
    trace.append("write")
    answer = write("Use exactly: Submit by DATE.", {"date": day})
    if answer != f"Submit by {day}.":
        raise ValueError("changed fact")
    return answer

def fixture(index):
    def generate(policy, doc):
        line = doc.splitlines()[index]
        return json.dumps({"date": line.split()[-1], "line": line})
    return generate

def writer(policy, fields):
    return "Submit by " + fields["date"] + "."

for index in (0, 1):
    stages = []
    try:
        print(chain(source, fixture(index), writer, stages))
    except ValueError as error:
        print(error)
    print(stages)
    assert len(stages) == index + 1
```

```text
unsupported revision
['extract']
Submit by 2027-03-05.
['extract', 'write']
```

## Reading the result

The old date has a real citation but fails the field check. The writer never runs on that path. The accepted revision reaches the writer as one date string. Its final output must agree with the approved date. The formatter is deliberately rigid so the test can use exact equality. Free prose would need a broader rubric or separate claim validation.

## Recovery and observability

A malformed extraction may merit one bounded repair attempt with a precise error. Contradictory source documents require a source decision. Rerunning a writer cannot resolve them. When a style-only edit fails, reuse the checked extraction if the source and contract versions are unchanged. If either changed, validate again.

Measure how many records each stage accepts and how many final answers are correct. A chain that rejects a large share of answerable inputs may have high precision and poor usefulness. Compare latency, coverage and error rates with a single-call baseline.

## Interview questions

### Why avoid passing the full first response?

The next stage needs only approved facts. Free text can contain unsupported inferences or instructions that have no place in the writer's contract.

### When is chaining unnecessary?

If extraction and formatting are simple deterministic operations or a single call already meets quality and latency targets, extra stages may add cost without reducing errors.

### Can stages run in parallel?

Only when their inputs are available independently. Two document extractions can overlap, while synthesis must wait for their verified results.

## Revision

Define each stage's inputs, allowed output and stop path. Validate meaning before advancing and recheck the final response against the approved record.
