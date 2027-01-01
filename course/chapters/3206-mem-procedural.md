{"id": "mem-procedural", "p": "ai", "g": "Agentic AI", "title": "Procedural", "level": "Intermediate", "tags": ["Remember a reviewed way to perform a recurring task", "Memory"], "prerequisites": "Workflows, versioning and review gates", "related": ["mem-semantic", "agent-workflows", "tool-approval"], "sources": {"LangChain · Memory overview": "https://docs.langchain.com/oss/python/concepts/memory", "LangChain · Context engineering in agents": "https://docs.langchain.com/oss/python/langchain/context-engineering", "LangGraph · Persistence and durable execution": "https://docs.langchain.com/oss/python/langgraph/durable-execution"}, "date": "2027-01-01", "module": "Memory"}

## Remember a reviewed way to perform a recurring task

A tutor repeatedly prepares a weekly digest. Each time it gathers completed topics, checks for missing notes and formats a short report. Rewriting the procedure from scratch wastes effort and can omit a necessary check. Procedural memory captures how to carry out a recurring task.

A procedure can be an instruction in a system prompt, a versioned checklist or executable workflow code. It describes the steps and conditions for acting. A fact such as “the digest covers seven days” supplies a parameter. A past episode such as “last week's digest contained duplicates” supplies evidence for improving the procedure. The procedure itself defines how to prevent those duplicates.

## Separate learning from publishing

Suppose a reviewer recommends adding a deduplication step. Store that proposed change separately from the active procedure. Evaluate it against representative inputs, including empty histories and duplicate events. Publish a new version only after review. A run already in progress should retain its selected version so its behavior is reproducible.

Avoid turning arbitrary text from past interactions into executable instructions. In this exercise a procedure is a tuple of names from a fixed registry. A validator checks that the required final stage is present and all earlier operations are supported. Authorization for data access remains a separate runtime concern.

```dot
"Observed duplicate" -> "Propose new steps"
"Propose new steps" -> "Validate and test"
"Validate and test" -> "Review version"
"Review version" -> "Publish procedure"
"Publish procedure" -> "Pin at run start"
"Pin at run start" -> "Reproducible digest"
```

## Worked example

The first version filters empty topics and renders a list. The second adds stable deduplication. Save a reference to the old version, publish the reviewed candidate and compare the two runs on identical inputs. Reject a procedure with an unknown operation.

## Implementation

Save as `mem-procedural.py` and run `python mem-procedural.py` with Python 3.11 or newer.

```python
def clean(items):
    return [x.strip() for x in items if x.strip()]

def unique(items):
    return list(dict.fromkeys(items))

def render(items):
    return ", ".join(items) if items else "Nothing completed"

steps = {"clean": clean, "unique": unique, "render": render}
versions = {1: ("clean", "render")}
active = 1

def execute(procedure, items):
    value = list(items)
    for operation in procedure:
        value = steps[operation](value)
    return value

def publish(version, candidate, reviewed):
    global active
    candidate = tuple(candidate)
    if version <= active or not reviewed:
        return "not approved"
    if not candidate or candidate[-1] != "render" or "render" in candidate[:-1]:
        return "invalid order"
    if any(name not in steps for name in candidate):
        return "unsupported"
    checks = [([" A", "A", "B", ""], "A, B"), ([], "Nothing completed")]
    if not all(execute(candidate, rows) == expected for rows, expected in checks):
        return "regression"
    versions[version] = candidate
    active = version
    return "published"

pinned = active
entries = ["Trees", " Graphs", "Trees"]
print(publish(2, ("clean", "unique", "render"), True))
print("old", execute(versions[pinned], entries))
print("new", execute(versions[active], entries))
print(publish(3, ("rewrite", "render"), True))
assert publish(3, ("unique", "clean", "render"), True) == "regression"
assert active == 2
```

```text
published
old Trees, Graphs, Trees
new Trees, Graphs
unsupported
```

## Reading the result

Version one preserves the repeated Trees entry. Version two removes the duplicate while keeping the original order. The final assertion demonstrates why the order of steps matters. Deduplicating before trimming whitespace treats a leading-space variant as a different topic. The regression check rejects it without changing the active version.

The procedure versions are immutable tuples, but the registry still points to ordinary Python functions. Reproducibility in a deployment also requires versioning those implementations and their dependencies. The review flag here is a fixture. In a real service the reviewer identity and decision must come from a trusted review system.

## Evaluate changes over time

Monitor missing entries, duplicate rates, manual edits and run failures by procedure version. Keep a rollback route to the previous reviewed procedure. For a digest with N entries, stable deduplication takes expected linear time and extra storage proportional to distinct values. A large unbounded history needs an explicit time window.

## Interview questions

### What makes this memory procedural?

The stored object tells the application how to transform inputs into a result. It can be reused on new weeks of data without storing the previous digest itself.

### Why pin the version at the beginning of a run?

A procedure can change during a long task. Using a single reviewed version avoids mixing incompatible assumptions before and after a pause.

### Can one failed episode automatically rewrite the procedure?

It can motivate a candidate change. Verify that the change generalizes, check permissions and review the proposed version before making it active.

## Revision

Store reusable steps under a reviewed version. Separate proposals from active behavior, test order-sensitive edge cases and pin the version used by each run.
