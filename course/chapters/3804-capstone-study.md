{"id": "capstone-study", "p": "ai", "g": "Agentic AI", "title": "Study planner", "level": "Advanced", "tags": ["Build a study planner that adjusts after recall feedback", "Projects"], "prerequisites": "Learning objectives, scheduling and state transitions", "related": ["capstone-productivity", "agent-feedback", "mem-persistence"], "sources": {"Python · Heap queues": "https://docs.python.org/3/library/heapq.html", "Anthropic · Building effective agents": "https://www.anthropic.com/engineering/building-effective-agents", "Python · Dates and times": "https://docs.python.org/3/library/datetime.html"}, "date": "2027-01-01", "module": "Projects"}

## Build a study planner that adjusts after recall feedback

A student can spend thirty minutes revising before class. Several topics are overdue, another is new and a prerequisite is still weak. A useful assistant should select feasible work, explain why a chapter is deferred and update future suggestions from actual recall. Opening a chapter is weak evidence of mastery.

Store the estimated study time, prerequisite IDs, next review date and number of consecutive successful recalls for each topic. The planner reads this state and proposes a session. A separate observation step records a recall outcome only after the student reports it. The example uses synthetic feedback and never writes to Cadence's completion or journal keys.

## Explain the policy

First require every prerequisite to have at least one successful recall. Among eligible topics due today or earlier, prefer the oldest due date, then a shorter duration and a stable name. Include only items that fit the remaining time. This is a transparent heuristic. It optimizes neither long-term retention nor the number of topics globally.

After successful retrieval, extend the next interval according to a small bounded table. A miss resets the streak and schedules another review tomorrow. This illustrative table is a configurable product policy, with no claim that its intervals are optimal for a particular learner.

```dot
"topic records" -> "prerequisite check"
"prerequisite check" -> "due and fits"
"due and fits" -> "session draft"
"session draft" -> "reported recall"
"reported recall" -> "next due date" -> "topic records"
```

## Worked example

On January 5, arrays and queues are due. Graphs depends on queues, whose streak is zero. With thirty minutes the two eligible topics fit exactly. The student recalls queues and struggles with arrays. The following day graphs becomes eligible and arrays returns for review.

## Implementation

Save as `capstone-study.py` and run `python capstone-study.py` with Python 3.11 or newer.

```python
from datetime import date, timedelta
from dataclasses import dataclass, replace

@dataclass(frozen=True)
class Topic:
    minutes: int
    due: date
    streak: int = 0
    needs: tuple = ()

def propose(records, today, minutes):
    selected, reasons = [], {}
    order = sorted(records, key=lambda k: (records[k].due, records[k].minutes, k))
    for key in order:
        item = records[key]
        if any(records[p].streak == 0 for p in item.needs):
            reasons[key] = "prerequisite"
        elif item.due > today:
            reasons[key] = "not due"
        elif item.minutes > minutes:
            reasons[key] = "time"
        else:
            selected.append(key)
            minutes -= item.minutes
    return selected, reasons

def observe(item, today, recalled):
    streak = item.streak + 1 if recalled else 0
    days = (1,2,4,7,14)[min(streak,4)]
    return replace(item, streak=streak, due=today+timedelta(days=days))

day = date(2027,1,5)
records = {"arrays":Topic(10,date(2027,1,3),1),
           "queues":Topic(20,day),
           "graphs":Topic(20,day,needs=("queues",))}
first = propose(records, day, 30)
assert first == (["arrays","queues"], {"graphs":"prerequisite"})
print(first)
for key, success in [("arrays",False), ("queues",True)]:
    records[key] = observe(records[key], day, success)
second = propose(records, day + timedelta(days=1), 30)
assert second[0] == ["graphs","arrays"]
print(second)
assert propose(records, day + timedelta(days=1), 5)[0] == []
assert records["graphs"].streak == 0
```

```text
(['arrays', 'queues'], {'graphs': 'prerequisite'})
(['graphs', 'arrays'], {'queues': 'not due'})
```

## Reading the result

After success queues is due on January 7. Arrays resets to zero and returns January 6. Graphs was already due January 5 and is now eligible, so it precedes arrays. Simply appearing in the second plan leaves its own streak unchanged. An allocation of five minutes produces an empty plan instead of an overlong session.

The sort costs O(n log n) plus one traversal of the prerequisite references. Validate positive durations, missing prerequisite IDs and cycles before accepting an imported curriculum. Persist feedback with a unique session event ID to prevent a duplicated sync from extending a streak twice.

Evaluate the planner by whether recommendations fit, whether prerequisites are respected and how later recall changes. Keep the study interface self-directed. A skipped review is missing feedback and should remain distinct from an observed failure.

## Interview questions

### Why avoid unlocking a dependent topic within the same draft?

The prerequisite has only been scheduled. Recompute after a positive observation when same-session progression is desired.

### How could long lessons starve?

A repeated short time budget may exclude them indefinitely. Suggest a longer reserved block or a reviewed split into independent subtopics.

### How would multiple devices affect the record?

Merge uniquely identified feedback events under a defined date and ordering policy. Rebuild derived streaks from that history rather than adding device counters.

## Revision

Separate a proposed session from recorded recall. Preserve prerequisite evidence, explain deferrals and update due dates only from actual feedback.
