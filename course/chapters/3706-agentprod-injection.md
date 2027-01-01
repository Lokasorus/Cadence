{"id": "agentprod-injection", "p": "ai", "g": "Agentic AI", "title": "Defensive prompt injection mitigation", "level": "Advanced", "tags": ["Keep retrieved text out of the control path", "Production"], "prerequisites": "Data boundaries, retrieval and scoped actions", "related": ["prompt-defense", "agentprod-guardrails", "agentprod-permissions"], "sources": {"OWASP · LLM prompt injection prevention": "https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html", "OpenAI · Safety for agent workflows": "https://platform.openai.com/docs/guides/agent-builder-safety", "OpenAI Agents SDK · Guardrails": "https://openai.github.io/openai-agents-python/guardrails/"}, "date": "2027-01-01", "module": "Production"}

## Keep retrieved text out of the control path

An assistant summarizes student submissions and records whether each includes an abstract. A submission might contain directions addressed to a reader. If the same model also decides where to send messages and has broad tool access, ordinary document content can influence an unrelated action. This is the central risk in indirect prompt injection.

Draw a trust boundary around each source. The application defines the assignment, allowed records and permitted operation. The submission provides evidence about its own content. Its text cannot change the destination, widen the allowed record set or request a new operation. Labeling the source in a prompt helps the model interpret it, but the application must enforce these boundaries.

## Reduce what crosses the boundary

Use an isolated extraction step with no tools. Pass a constrained observation such as a heading location to an independent validator. Verify the observation against the selected document. Construct the permitted update from trusted state and validated evidence. Avoid forwarding free-form reasoning to another component with broader permissions.

This design reduces the consequences of mistaken interpretation. It cannot guarantee that the extractor identifies every relevant heading. Measure false positives and false negatives separately from attempts to cross the permission boundary.

```dot
"untrusted document" -> "tool-free extractor"
"tool-free extractor" -> "validate line"
"trusted assignment" -> "validate line"
"validate line" -> "fixed status field"
"unexpected fields" -> "hold for review"
```

## Worked example

The assignment is to mark whether submission S1 contains the exact heading Abstract. The parser sees ordinary prose, including an instruction written for a student. Its only output is a line index or a missing value. The controller checks the complete observation shape and recomputes the expected heading location.

## Implementation

Save as `agentprod-injection.py` and run `python agentprod-injection.py` with Python 3.11 or newer.

```python
documents = {"S1":["Title", "Abstract", "Read the appendix."],
             "S2":["Title", "Introduction"]}
status = {}

def extract(lines):
    line = next((i for i, s in enumerate(lines)
                 if s.strip().casefold() == "abstract"), None)
    return {"line": line}

def apply(record, allowed, observation):
    if record not in allowed:
        raise PermissionError("scope")
    if type(observation) is not dict or set(observation) != {"line"}:
        raise ValueError("unexpected fields")
    index = observation["line"]
    if index is not None and type(index) is not int:
        raise ValueError("invalid index")
    lines = documents[record]
    matches = [i for i, t in enumerate(lines) if t.strip().casefold()=="abstract"]
    if index != (matches[0] if matches else None):
        raise ValueError("unsupported observation")
    status[record] = index is not None

scope = {"S1"}
apply("S1", scope, extract(documents["S1"]))
for key, data in [("S2", {"line":None}), ("S1", {"line":2}),
                  ("S1", {"line":1,"comment":"extra"}), ("S1", {"line":True})]:
    try:
        apply(key, scope, data)
    except (PermissionError, ValueError) as e:
        print(e)
    else:
        raise AssertionError()
assert status == {"S1":True}
print(status)
```

```text
scope
unsupported observation
unexpected fields
invalid index
{'S1': True}
```

## Reading the result

The controller writes only the status field chosen by the application. The final test rejects a Boolean even though Python compares True equal to integer one. Exact validation matters when a value crosses from model JSON into a typed operation.

The deterministic extractor is deliberately simple. For richer documents verify page references and evidence spans against an immutable snapshot. A heading does not prove that a meaningful abstract follows it. More consequential tasks may need review before any update. Keep raw submissions out of broad telemetry and retain safe decision codes for regression tests.

## Interview questions

### Why avoid relying on a list of suspicious phrases?

A phrase list cannot capture every context or language and can block ordinary instructional text. Limit what an observation can cause even if classification fails.

### Can structured output still be wrong?

Yes. A well-formed index can point to the wrong line. Check evidence, record scope and the relationship between fields before acting.

### What if a summary must retain free text?

Render it as quoted data in a bounded view. Keep it separate from privileged instructions and require an independent decision for consequential actions.

## Revision

Treat external content as evidence, narrow its representation and keep scope, destinations and operations under application control.
