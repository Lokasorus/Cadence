{"id": "design-principles", "p": "book", "g": "Computer architecture", "title": "Design principles", "level": "Intermediate", "tags": ["Separating a reminder decision from its delivery", "Computer architecture"], "prerequisites": "Functions, interfaces and testing", "related": ["interfaces", "engineering"], "sources": {"SOLID Principles with Real Life Examples - GeeksforGeeks": "https://www.geeksforgeeks.org/system-design/solid-principle-in-programming-understand-with-real-life-examples/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Separating a reminder decision from its delivery

A deadline reminder originally checks the current time, queries all tasks, formats a message, sends an email and marks the task delivered inside one method. A quiet-hours change now risks breaking email delivery. A second channel requires duplicating the deadline rule. The code has several independent reasons to change.

Single responsibility suggests separating scheduling policy from delivery and persistence. Dependency inversion lets the policy depend on a small capability supplied by a caller. Interface segregation keeps that capability narrow. The client should be able to substitute a test recorder for an actual delivery mechanism while preserving the same success and failure semantics.

An abstraction earns its place when a variation is real. Start with functions when the contract is a single operation. Introduce a richer interface when lifecycle, retries or additional behavior require it. Making every helper a separate class can add navigation cost without improving the design.

```dot
"Task list and clock" -> "Select due reminders"
"Select due reminders" -> "Dispatch" -> "Delivery function"
"Delivery function" -> {"Local recorder" "Notification adapter"}
"Dispatch" -> "Record accepted IDs"
```

## Worked example

Three tasks have deadlines 5, 8 and 12. At minute 8 the first two are due. The delivery function accepts A and declines B. Record only A as accepted. A second attempt at minute 9 should offer B again, skip A and leave C untouched. There is no need to send any real notifications to test the behavior.

## Implementation

Save as `design-principles.py` and run `python design-principles.py` with Python 3.11 or newer.

```python
def due(tasks, now, accepted):
    return [key for key, at in tasks if at <= now and key not in accepted]

def dispatch(keys, send, accepted):
    for key in keys:
        if send(key):
            accepted.add(key)

tasks = [("A",5),("B",8),("C",12)]
accepted, calls = set(), []
def record(key):
    calls.append(key)
    return key != "B" or len(calls) > 2

for minute in [8,9]:
    dispatch(due(tasks,minute,accepted), record, accepted)
    print(minute, sorted(accepted))
assert calls == ["A","B","B"]
assert accepted == {"A","B"}
```

```text
8 ['A']
9 ['A', 'B']
```

## Reading the result

The policy reads a supplied clock and a snapshot of unique task IDs. Membership checks take expected constant time, so selection is linear and the selected list uses O(due tasks) extra space. The recorder simulates one refusal. A crash between delivery and recording acceptance could still duplicate a reminder. A durable outbox and a stable delivery key address a different requirement from separation of responsibilities.

## Interview questions

### Where does open-closed design help?

A new delivery channel can implement the existing send contract without editing the deadline selection logic.

### How could a new channel violate substitutability?

Returning true when a request was silently dropped would violate a contract defining true as durable acceptance.

### When would you combine two components again?

If they share the same invariant and always change together, splitting them can scatter a single decision. Prefer boundaries justified by actual change and test needs.

## Revision

Identify reasons to change, define a narrow observable contract and test both accepted and refused outcomes.
