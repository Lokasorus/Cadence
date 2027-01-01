{"id": "devops-fixtures", "p": "devops", "g": "DevOps and testing", "module": "Integration testing", "title": "Test fixtures and deterministic clocks", "level": "Beginner", "tags": ["Reproduce a reminder at the exact deadline", "Integration testing"], "prerequisites": "Functions and timezone-aware timestamps", "related": ["mern-unit", "devops-boundaries"], "sources": {"datetime — Basic date and time types — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/datetime.html", "unittest — Unit testing framework — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/unittest.html", "How to use fixtures - pytest documentation": "https://docs.pytest.org/en/stable/how-to/fixtures.html"}, "date": "2027-01-01"}

## Reproduce a reminder at the exact deadline

A reminder test passes before lunch and fails in the evening. Another fails only when it follows the test that marks a task complete. Both have invisible inputs. One reads the current time from the machine. The other mutates a shared object and assumes the next test starts from the original values.

A fixture is the known starting state and resources a test needs. Its lifetime matters. A fresh task per case is cheap and prevents a completion from leaking across calls. A shared read-only catalogue may be reasonable when setup is expensive. Separate the cost of creating a service from the lifetime of the mutable data stored in it.

## Give the clock an interface

Define a reminder to be due if a scheduled task is incomplete and its deadline is at or before one captured instant. Missing deadlines are intentionally unscheduled. Pass a callable that returns the instant. A normal caller can supply the system clock. A test supplies a fixed value. Capture it once per batch so two identical tasks cannot straddle an invisible tick.

Use timezone-aware instants. An offset identifies which instant a local wall clock refers to. A naive timestamp without any timezone cannot safely be compared here. Reject it near the boundary instead of guessing the user's zone. The diagram feeds the same captured instant to every comparison.

```dot
"Fixture factory" -> "Fresh tasks"
"Clock" -> "One UTC instant" [label="read once"]
"Fresh tasks" -> "Eligibility"
"One UTC instant" -> "Eligibility"
"Eligibility" -> "Notify" [label="due and open"]
"Eligibility" -> "Skip" [label="later or done"]
```

## Worked example

Freeze time at 12:00 UTC on May 6. Grid is due at 17:30 with a positive five-hour-thirty-minute offset. Subtract that offset and its deadline is exactly noon UTC. Flex is due one second later. At noon choose only Grid. Advance the supplied clock by one second and both qualify. Mark Grid complete and check again with the original instant. A fresh fixture should still include Grid.

The controlled clock can test the last microsecond before the boundary without asking the computer to sleep. The invalid timestamp case demonstrates why an implicit local zone is a poor test default.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
from datetime import datetime, timedelta, timezone
from unittest.mock import Mock

t = datetime(2026,5,6,12,tzinfo=timezone.utc)
def fixture():
    return [
        {"id":"Grid", "due":datetime.fromisoformat("2026-05-06T17:30:00+05:30"),
         "done":False},
        {"id":"Flex", "due":t+timedelta(seconds=1), "done":False},
        {"id":"Draft", "due":None, "done":False}
    ]

def due(rows, clock):
    now = clock()
    if now.utcoffset() is None:
        raise ValueError("ambiguous clock")
    result = []
    for row in rows:
        when = row["due"]
        if when is None or row["done"]:
            continue
        if when.utcoffset() is None:
            raise ValueError("ambiguous deadline")
        if when <= now:
            result.append(row["id"])
    return result

for offset, expected in [(-1,[]),(0,["Grid"]),(1000000,["Grid","Flex"])]:
    clock = Mock(return_value=t+timedelta(microseconds=offset))
    actual = due(fixture(),clock)
    clock.assert_called_once_with()
    assert actual == expected
    print(offset, actual)
rows = fixture()
rows[0]["done"] = True
assert due(rows,lambda:t) == []
assert due(fixture(),lambda:t) == ["Grid"]
rows[1]["due"] = t.replace(tzinfo=None)
try:
    due(rows,lambda:t)
except ValueError as e:
    assert str(e) == "ambiguous deadline"
    print(e)
else:
    raise AssertionError("missing validation")
```

```text
-1 []
0 ['Grid']
1000000 ['Grid', 'Flex']
ambiguous deadline
```

## Reading the result

The printed offsets are microseconds relative to noon. Equality is the important edge. Replacing the inclusive comparison with a strict one would exclude Grid at zero. The final invalid row is active, so the test reaches timestamp validation. Completed rows are skipped by design.

The clock substitute tests scheduling decisions. It says nothing about operating system timers or how a queue delivers notifications. For an actual scheduler, add an integration test with a controllable event source. Use elapsed monotonic time for wait budgets and calendar instants for business deadlines. All fixtures disappear with this process.

## Interview questions

### Why create fresh nested objects?

Copying only the outer list would still share task dictionaries. Use a factory or immutable rows when tests change individual fields.

### Why capture now once?

A batch needs a single decision boundary. If requirements say to evaluate at actual delivery, refresh the instant at that later boundary and test both policies.

### How would you test daylight saving transitions?

Define which timezone owns a local deadline and how ambiguous or skipped local times are resolved. Test both occurrences of a repeated hour using explicit instants and assert the intended number of reminders.

## Revision

Own the fixture lifetime. Supply the clock. Test immediately before, at and after equality. Separate wall-clock decisions from elapsed deadlines.
