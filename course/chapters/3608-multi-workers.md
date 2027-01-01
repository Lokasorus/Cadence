{"id": "multi-workers", "p": "ai", "g": "Agentic AI", "title": "Workers", "level": "Intermediate", "tags": ["Build a specialist that returns verifiable work", "Multi-agent"], "prerequisites": "Scoped assignments and evidence references", "related": ["multi-delegation", "multi-supervisors"], "sources": {"Anthropic · Building a multi-agent research system": "https://www.anthropic.com/engineering/multi-agent-research-system", "LangChain · Subagents": "https://docs.langchain.com/oss/python/langchain/multi-agent/subagents", "Anthropic · Writing effective tools for agents": "https://www.anthropic.com/engineering/writing-tools-for-agents"}, "date": "2027-01-01", "module": "Multi-agent"}

## Build a specialist that returns verifiable work

A specialist receives one portion of a report and the instruction to extract measurements. Its best contribution is a small record the parent can check against a source. A fluent paraphrase can silently change a unit, round a value or mix two measurements from different experiments.

Define the worker's input contract around an immutable document revision, a limited set of sections and the exact measurement requested. Its output should include the observed value, unit and locator. It also needs a way to express absence or ambiguity without guessing. This makes a failed extraction actionable for the parent.

## Keep local reasoning local

The worker may inspect many lines while producing one observation. Returning every intermediate note increases context pressure and can leak out-of-scope content. Send the source reference and minimal supporting text. Give the verifier independent access to the original revision so it can check the locator.

A worker can be a deterministic parser when the input is regular. Reserve model interpretation for ambiguous material and validate its proposed spans against the actual source. An explicit parser is also useful as a baseline for measuring the extra coverage a model provides.

```dot
"scoped document" -> "scan exact metric"
"scan exact metric" -> "missing" [label="zero"]
"scan exact metric" -> "review" [label="many"]
"scan exact metric" -> "value and locator" [label="one"]
"value and locator" -> "parent rechecks"
```

## Worked example

A latency report uses one integral measurement per line. The worker is responsible for p95 measured in milliseconds. It must ignore a p50 observation, decline a seconds-only report and flag multiple candidate values. The parent rechecks the exact line against the expected revision.

## Implementation

Save as `multi-workers.py` and run `python multi-workers.py` with Python 3.11 or newer.

```python
import re
from dataclasses import dataclass, replace

@dataclass(frozen=True)
class Evidence:
    revision: str
    line: int
    millis: int

rule = re.compile(r"p95 = ([0-9]{1,6}) ms")

def extract(revision, lines):
    found = []
    for index, text in enumerate(lines, 1):
        match = rule.fullmatch(text)
        if match:
            found.append(Evidence(revision, index, int(match[1])))
    if len(found) == 1:
        return "found", found[0]
    return ("ambiguous" if found else "missing"), None

def verify(revision, lines, e):
    if e.revision != revision or not 1 <= e.line <= len(lines):
        return False
    match = rule.fullmatch(lines[e.line - 1])
    return bool(match and int(match[1]) == e.millis)

rows = ["p50 = 20 ms", "p95 = 83 ms"]
status, item = extract("v4", rows)
assert verify("v4", rows, item)
assert not verify("v5", rows, item)
assert not verify("v4", rows, replace(item, millis=82))
print(status, item)
for report in [["p95 = 1 s"], rows + ["p95 = 91 ms"]]:
    state, result = extract("v4", report)
    assert result is None
    print(state)
```

```text
found Evidence(revision='v4', line=2, millis=83)
missing
ambiguous
```

## Reading the result

The accepted record points to line two and carries 83 in the agreed unit. Unit conversion is outside the parser's contract. “Missing” means no eligible observation in the supplied scope. A broader worker might deliberately support decimal seconds with exact conversion and separate validation.

The scan takes time proportional to the text examined and stores every candidate. If only uniqueness matters, stop at the second match and keep constant extra state. The parent checks one locator. For high-impact decisions independently verify that no equally relevant observation was omitted and confirm the experimental conditions.

## Interview questions

### Why include the revision when line numbers already exist?

Even inserting a heading can shift every locator. A revision binds a position to a particular document.

### Can the verifier prove that the benchmark is correct?

It proves correspondence with a line. Test methodology, sample size and the reliability of the source require additional review.

### What should a worker do with two equally plausible values?

Return ambiguity with scoped references if allowed. The coordinator can request a narrower experiment or a human choice.

## Revision

Return a typed observation with a stable locator, define the unit precisely and make uncertainty a valid worker result.
