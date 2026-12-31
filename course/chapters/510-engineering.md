{"id": "engineering", "p": "book", "g": "Computer architecture", "title": "Software engineering", "level": "Beginner", "tags": ["Turning a vague request into behavior a team can maintain", "Computer architecture"], "prerequisites": "Functions, tests and data structures", "related": ["lifecycle", "tests-core"], "sources": {"Introduction to Software Engineering - GeeksforGeeks": "https://www.geeksforgeeks.org/software-engineering/software-engineering-introduction-to-software-engineering/", "unittest — Unit testing framework — Python 3.15.3 documentation": "https://docs.python.org/3/library/unittest.html"}, "date": "2026-12-31"}

## Turning a vague request into behavior a team can maintain

A product request says to show overdue tasks first. Two engineers can implement that sentence differently. Are completed tasks visible? Is a task overdue at the exact deadline? How should items with no deadline sort? Software engineering includes discovering these decisions, recording them and maintaining their meaning through changes.

Suppose the team agrees on integer minutes on one shared timeline. Completed tasks are excluded. An open task is overdue only when its deadline is strictly before now. Within overdue and upcoming groups sort by deadline and then stable task ID. Unscheduled work comes last. These rules can be reviewed by a user and exercised by tests.

Separate policy from presentation and the clock. A function accepting tasks and a supplied time can be used by a phone list, a desktop view and a report without each inventing its own boundary rule. Keep persistence and notification effects outside that calculation.

```dot
"User request" -> "Boundary decisions" -> "Ranking policy"
"Task snapshot" -> "Ranking policy"
"Explicit time" -> "Ranking policy" -> {"List view" "Acceptance tests"}
```

## Worked example

At minute 60, a completed task due at 10 disappears. Two open tasks due at 59 are overdue, ordered by ID. A task due at 60 is still on time. An unscheduled task follows. At minute 61 the task due at 60 changes label even if no stored row has changed.

## Implementation

Save as `engineering.py` and run `python engineering.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Task:
    id: str
    due: int | None
    done: bool = False

def agenda(tasks, now):
    def entry(t):
        bucket = 2 if t.due is None else int(t.due >= now)
        return bucket, t.due, t.id
    return [(key, ("late","planned","unscheduled")[group])
            for group, _, key in sorted(entry(t) for t in tasks if not t.done)]

items = [Task("B",59),Task("D",None),Task("A",59),
         Task("E",10,True),Task("C",60)]
print(agenda(items,60))
assert agenda(items,60) == [("A","late"),("B","late"),
                            ("C","planned"),("D","unscheduled")]
assert agenda(items,61)[2] == ("C","late")
assert agenda([],60) == []
```

```text
[('A', 'late'), ('B', 'late'), ('C', 'planned'), ('D', 'unscheduled')]
```

## Reading the result

The numeric bucket prevents a comparison between an absent deadline and an integer. The secondary keys make output independent of input order for unique IDs. Filtering takes O(n) time and sorting k open tasks takes O(k log k) comparisons and O(k) extra storage. A real application should specify time zones at input boundaries and refresh the view at relevant deadlines.

## Interview questions

### What is an acceptance criterion here?

A completed task never appears, and a task due exactly now is labeled planned. Each describes behavior a stakeholder can check.

### Why inject the current time?

It makes boundary tests repeatable and gives every item in a single render the same reference instant.

### How would you change the policy safely?

Capture existing cases, agree on the changed boundary, update tests and policy together, and verify each consumer including offline and restored views.

## Revision

Translate a request into examples and edge cases. Isolate a deterministic policy and test the behavior people rely on.
