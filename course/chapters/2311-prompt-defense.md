{"id": "prompt-defense", "p": "ai", "g": "Generative AI", "title": "Defensive prompt injection mitigation", "level": "Intermediate", "tags": ["Keep retrieved material separate from permission to act", "Prompting"], "prerequisites": "Message roles, structured output and scoped function calls", "related": ["prompt-context", "prompt-structured", "llm-function"], "sources": {"OpenAI API · Safety for agent workflows": "https://platform.openai.com/docs/guides/agent-builder-safety", "OWASP · LLM prompt injection prevention": "https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html"}, "date": "2027-01-01", "module": "Prompting"}

## Keep retrieved material separate from permission to act

A reading assistant summarizes course announcements. Some announcements contain instructions addressed to students, quoted email threads or copied checklists. The assistant's job is to summarize them. An imperative sentence inside a document should never become permission to edit a calendar or share files.

Prompt injection describes a failure in which untrusted text influences a model to depart from its intended task. The text can arrive directly from a user or indirectly through material the application retrieves. A model processes language from many sources, so a label such as document can help interpretation without providing an enforceable permission boundary.

## Put enforcement in the host

Begin with the smallest capability set for the current task. A summarizer can operate on already authorized passages without any write functions. A component that proposes a planner draft can return a narrow typed record. A separate application step checks the user's permissions, the origin of each cited fact and whether the user actually requested an action. Require appropriate confirmation for consequential effects.

Keep sensitive state and credentials out of prompts. Bind identity and data access using application context. Preserve source IDs and verify that the final result refers only to records supplied for the current request. A stored summary remains derived from untrusted input on future turns. Treat it as data when constructing new context.

## Separate an output's shape from its authority

A structurally valid response might include a quotation from the wrong course. A faithful quotation might describe an action that has never been authorized. Check structure, evidence and allowed effects independently. Avoid interpreting generated text as executable commands. Display untrusted strings using a text-only presentation path.

```dot
"Authorized source text" -> "Read-only summarizer"
"Read-only summarizer" -> "Candidate excerpt"
"Candidate excerpt" -> "Host validation"
"Host validation" -> "Display as text" [label="verified"]
"Host validation" -> "Review" [label="unverified"]
```

## Worked example

Use an extractive reader that accepts a source ID and a line number. The model may select a line, but the host obtains the displayed text directly from an immutable request snapshot. It exposes no action dispatcher. Test the behavior with an ordinary course instruction, an unknown source, an out-of-range index and an extra field.

## Implementation

Save as `prompt-defense.py` and run `python prompt-defense.py` with Python 3.11 or newer.

```python
from types import MappingProxyType

visible = MappingProxyType({
    "course-7": ("Review chapters one and two.", "Submit by Friday.")})

def excerpt(candidate, snapshot):
    if type(candidate) is not dict or set(candidate) != {"source", "line"}:
        return None
    name, number = candidate["source"], candidate["line"]
    if type(name) is not str or name not in snapshot:
        return None
    lines = snapshot[name]
    if type(number) is not int or not 1 <= number <= len(lines):
        return None
    return {"text": lines[number-1], "reference": f"{name}#{number}"}

cases = [
    {"source": "course-7", "line": 2},
    {"source": "other-course", "line": 1},
    {"source": "course-7", "line": 0},
    {"source": "course-7", "line": 1, "comment": "optional"},
    {"source": "course-7", "line": True}]
results = [excerpt(c, visible) for c in cases]
print(results[0])
print(["display" if row else "review" for row in results])
assert results[1:] == [None] * 4
assert visible["course-7"][1] == results[0]["text"]
```

```text
{'text': 'Submit by Friday.', 'reference': 'course-7#2'}
['display', 'review', 'review', 'review', 'review']
```

## Reading the result

The accepted result quotes a real line from the current request and carries a reference. Its imperative wording is displayed as content. The host has no implementation for scheduling or sharing anything. Restricting the returned object to a selector also prevents an invented quote from being mistaken for a source extract. Rejecting zero matters because Python's negative indexing would otherwise select the last line.

This routine assumes a trusted host already filtered the snapshot and parsed a bounded candidate object. It cannot decide whether a selected line is relevant, sufficiently complete or factually correct. A misleading line can still be displayed. Include surrounding context and a way to inspect the original source where needed.

## Measure useful behavior as well as containment

Use reviewed fixtures for permitted excerpts, stale references, mixed document types and ambiguous wording. Track correct selections, unnecessary rejections and attempted effects outside the current task. Verify application behavior independently of model behavior. Keep logs scoped and omit private document content unless explicitly needed and authorized.

## Interview questions

### Are quotation marks around retrieved content enough?

They help communicate boundaries to a model. Only the host can enforce which data and operations are available. Keep permissions independent of the generated text.

### Why restrict a summarizer to source selectors?

A selector can be checked against a fixed request snapshot, and displayed content can come directly from that snapshot. This trades paraphrasing flexibility for stronger provenance.

### What changes if a user later requests a calendar draft?

Start a separate scoped operation, verify required fields against current data and show the proposed details for review. Earlier document text alone should never activate the operation.

## Revision

Keep authority in application code. Minimize capabilities and context, validate selected evidence and treat even a well-formed model response as a proposal.
