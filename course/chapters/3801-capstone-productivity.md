{"id": "capstone-productivity", "p": "ai", "g": "Agentic AI", "title": "Personal productivity", "level": "Advanced", "tags": ["Build a daily planner that revises a proposal after a calendar change", "Projects"], "prerequisites": "Constraint checks, approvals and replanning", "related": ["agentprod-approval", "multi-planning", "agentprod-limits"], "sources": {"LangChain · Personal assistant with subagents": "https://docs.langchain.com/oss/python/langchain/multi-agent/subagents-personal-assistant", "Python · Iterator building blocks": "https://docs.python.org/3/library/itertools.html", "Anthropic · Building effective agents": "https://www.anthropic.com/engineering/building-effective-agents"}, "date": "2027-01-01", "module": "Projects"}

## Build a daily planner that revises a proposal after a calendar change

A student has a short free period, several tasks and a fixed meeting. The assistant should return a feasible draft with a reason for each omission. If another meeting appears before approval, an old plan must be reconsidered. This project operates on a local schedule and leaves the real Cadence planner untouched.

Separate the responsibilities. A task reader supplies durations, deadlines and utility scores. A calendar reader supplies immutable busy intervals and a revision. A planner searches for a valid arrangement. A commit gate checks a specific reviewed proposal against current state. A language model could translate prose into candidate tasks, but a deterministic scheduler should establish feasibility.

## Specify the scheduling model

Use half-open intervals measured in minutes after 09:00. An activity ending exactly when a meeting starts is allowed. Tasks are indivisible, run on one resource and may appear in any order. A deadline constrains the finish. The primary objective maximizes total utility. Equal scores favor more completed tasks, then earlier completion, then stable task identifiers.

For each order, place the next item at its earliest feasible start. When it overlaps a meeting, advance to that meeting's end. With no release constraints or setup costs, moving a task later in a fixed order cannot improve the remaining available time.

```dot
"task list and revision" -> "enumerate orders"
"enumerate orders" -> "skip busy intervals"
"skip busy intervals" -> "highest feasible score"
"highest feasible score" -> "review"
"review" -> "replan" [label="stale"]
"review" -> "save locally" [label="match"]
```

## Worked example

The free period lasts ninety minutes. A meeting occupies minutes 30 to 45. Reading needs thirty minutes before minute 45, coding needs forty minutes before minute 90, and revision needs fifteen. A new meeting later blocks part of the coding window. Recompute the proposal before saving it.

## Implementation

Save as `capstone-productivity.py` and run `python capstone-productivity.py` with Python 3.11 or newer.

```python
from itertools import permutations

tasks = {"read":(30,45,5), "code":(40,90,8), "review":(15,90,3)}

def propose(tasks, busy, revision):
    choices = []
    for n in range(len(tasks)+1):
        for order in permutations(sorted(tasks), n):
            end, score, blocks = 0, 0, []
            for name in order:
                length, due, benefit = tasks[name]
                start = end
                for a, b in sorted(busy):
                    if start < b and start + length > a:
                        start = b
                end = start + length
                if end > min(due, 90):
                    break
                blocks.append((name, start, end))
                score += benefit
            else:
                choices.append((-score, -n, end, tuple(blocks)))
    best = min(choices)
    selected = {x[0] for x in best[3]}
    return revision, best[3], tuple(sorted(tasks.keys()-selected))

saved = {}
def accept(proposal, current):
    if proposal[0] != current or current in saved:
        return False
    saved[current] = proposal[1]
    return True

busy = [(30,45)]
before = propose(tasks, busy, 1)
assert before[2] == ("review",)
print("initial", before)
busy.append((60,75))
assert not accept(before, 2)
after = propose(tasks, busy, 2)
assert after[2] == ("code",)
assert accept(after, 2) and not accept(after, 2)
print("revised", after)
assert propose(tasks, [(0,90)], 3)[1] == ()
```

```text
initial (1, (('read', 0, 30), ('code', 45, 85)), ('review',))
revised (2, (('read', 0, 30), ('review', 45, 60)), ('code',))
```

## Reading the result

The original plan earns thirteen points by filling the first thirty minutes with reading and using forty of the remaining forty-five for coding. The unused five minutes cannot fit revision. After the change there is no continuous forty-minute period. Reading and review together earn eight points. Display the missing task alongside the reason and ask whether splitting coding is acceptable.

The algorithm explores every ordered subset, so growth is factorial. Use this solver as a correctness oracle for small workloads. Larger calendars need bounded search, constraint programming or an explicit heuristic. Pre-sort busy intervals once and validate durations, interval bounds and timezone conversion before planning.

The local gate assumes only reviewed proposals reach it. A real integration should store an immutable proposal under an authenticated user, bind both calendar and task revisions, and atomically check those revisions when applying the accepted plan.

## Interview questions

### Why avoid sorting only by utility?

A long high-value task can crowd out several smaller tasks with higher combined utility. Enumeration reveals the global objective on small inputs.

### How would you support prerequisites?

Only extend a partial plan with tasks whose predecessors already finished. Reject missing dependencies and cycles before search.

### What should be measured after deployment?

Track infeasible proposals, stale-plan rejections, accepted changes and later user edits. A high theoretical score can hide poor preferences or insufficient breaks.

## Revision

Observe both tasks and availability, solve explicit constraints and treat a changed calendar as a new decision requiring review.
