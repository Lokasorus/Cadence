{"id": "prompt-context", "p": "ai", "g": "Generative AI", "title": "Context engineering", "level": "Intermediate", "tags": ["Select current evidence and keep its origin visible", "Prompting"], "prerequisites": "Token budgets, retrieval and provenance", "related": ["llm-window", "llm-hallucinations", "prompt-templates"], "sources": {"Anthropic · Effective context engineering for AI agents": "https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents", "Liu et al. · Lost in the Middle": "https://arxiv.org/abs/2307.03172"}, "date": "2027-01-01", "module": "Prompting"}

## Select current evidence and keep its origin visible

A student asks when the operating systems assignment is due. The conversation contains an old deadline, a current course announcement, a reminder for another class and the student's preferred answer format. Passing every available item into the prompt can introduce conflicting dates and unrelated personal information. Context engineering decides what the model needs to see at this moment.

A request can contain stable instructions, the active task, authoritative state, retrieved evidence, prior turns and tool results. Each has a different owner and lifetime. A user preference can influence formatting without overriding an official deadline. A summary can help continuity without becoming the source of truth for a changed fact.

## Apply eligibility before ranking

Start by selecting records the current user may access and that belong to the requested course. Exclude future revisions and invalidated material. Resolve superseded versions within the same logical document using an authoritative revision order. If two equally authoritative current records disagree, surface the conflict. A relevance score cannot establish which source is authorized or current.

Only then rank by relevance and fit the retained items into the available context. Attach stable record IDs and dates. Keep the original text retrievable so a displayed citation can be checked. Budget for the response and measure the final serialized input. A short but stale record is a poor substitute for a missing current one.

```dot
"Candidate announcements" -> "Course and access"
"Course and access" -> "As-of revision"
"As-of revision" -> "Choose newest per ID"
"Choose newest per ID" -> "Budget with citations"
"Budget with citations" -> "Request evidence"
```

## Worked example

Build a context for the OS course as of revision three. The deadline notice has an older revision one and a newer revision three. A private note is out of scope. A revision four notice is not yet effective. Use supplied token estimates and require that the deadline itself fit before adding any optional record.

## Implementation

Save as `prompt-context.py` and run `python prompt-context.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Note:
    key: str
    course: str
    rev: int
    visible: bool
    text: str
    cost: int

notes = [
    Note("due", "OS", 1, True, "Due Monday", 4),
    Note("due", "OS", 3, True, "Due Thursday", 4),
    Note("due", "OS", 4, True, "Due Friday", 4),
    Note("due", "DB", 3, True, "Due Wednesday", 4),
    Note("staff", "OS", 3, False, "Internal draft", 3),
    Note("format", "OS", 2, True, "Use PDF", 3)]

def assemble(records, course, as_of, budget):
    latest, versions = {}, {}
    for n in records:
        if n.course != course or not n.visible or n.rev > as_of:
            continue
        version = (n.key, n.rev)
        if version in versions and versions[version] != n:
            raise ValueError("conflicting revision")
        versions[version] = n
        old = latest.get(n.key)
        if old is None or n.rev > old.rev:
            latest[n.key] = n
    if "due" not in latest or latest["due"].cost > budget:
        return []
    result = []
    for key in ["due", "format"]:
        n = latest.get(key)
        if n and n.cost <= budget:
            result.append(f"[{course}/{key}/{n.rev}] {n.text}")
            budget -= n.cost
    return result

conflict = Note("due", "OS", 3, True, "Due Saturday", 4)
try:
    assemble(notes + [conflict], "OS", 3, 7)
except ValueError as err:
    print(err)
else:
    raise AssertionError("conflict missed")
print(assemble(notes, "OS", 3, 7))
print(assemble(notes, "OS", 2, 4))
assert assemble(notes, "OS", 3, 3) == []
assert assemble(notes[::-1], "OS", 3, 4) == ["[OS/due/3] Due Thursday"]
```

```text
conflicting revision
['[OS/due/3] Due Thursday', '[OS/format/2] Use PDF']
['[OS/due/1] Due Monday']
```

## Reading the result

The current seven-unit context holds the deadline and format. Asking as of revision two recovers the earlier deadline. The small budget returns no evidence because the required notice cannot fit. The caller must treat that result as insufficient evidence, even if the conversation contains a plausible date.

This example assumes the application supplies an authoritative visibility flag and a monotonic revision sequence. Real systems must enforce permissions at the data boundary and handle revocation, deletion and effective timestamps. Resolve versions within the right scope before reusing caches. A cache entry keyed only by question can return another class's answer.

## Evaluate the context independently

For each held-out question record the required source IDs. Measure whether the candidate set contains them, whether selection kept them and whether the final answer cites them accurately. Move evidence through the prompt while holding content fixed to detect position sensitivity. These tests distinguish context assembly errors from generation errors.

## Interview questions

### Why keep citations during selection?

If IDs are added after generation, the system may be unable to reconstruct which revision supplied a claim. Include identity and revision when building the context.

### Can a shorter context improve answers?

Removing conflicting, obsolete or irrelevant records can reduce distraction. Removing the sole exception to a rule can also make an answer wrong. Evaluate on cases requiring multiple pieces of evidence.

### What happens when every relevant document is inaccessible?

Return a scoped insufficient-evidence result without disclosing inaccessible records. Do not broaden access automatically to satisfy the query.

## Revision

Filter by scope and time, resolve revisions, reserve required evidence and preserve source identity. Test what reaches the model before blaming its answer.
