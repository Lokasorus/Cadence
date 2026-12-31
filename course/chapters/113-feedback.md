{"id": "feedback", "p": "book", "g": "Operating systems", "title": "Multilevel feedback queue", "level": "Advanced", "tags": ["Learning from CPU consumption", "Operating systems"], "prerequisites": "Round robin and fixed multilevel queues", "related": ["multiqueue", "aging"], "sources": {"CPU Scheduling in Operating Systems - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/cpu-scheduling-in-operating-systems/", "Starvation and Aging in Operating Systems - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/starvation-and-aging-in-operating-systems/", "Operating Systems: Three Easy Pieces": "https://pages.cs.wisc.edu/~remzi/OSTEP/"}, "date": "2026-12-31"}

## Learning from CPU consumption

An interactive command and a background compiler may launch from the same shell. Their first CPU request does not reveal how long either will run. A multilevel feedback queue gives new jobs an early turn and revises their rank as it observes service consumption.

Choose the highest nonempty level, rotate peers and demote a task after it consumes its allotment. A quantum limits one turn. An allotment limits total service at a level, possibly across multiple turns. Retaining that total across voluntary yields stops a job from keeping top priority simply by yielding just before every timer expiry.

Longer quanta at lower levels amortize context switches. Periodic boosts can rescue long-waiting jobs and help a previously CPU-heavy job whose behavior has changed.

```dot
"New jobs" -> "Q0 · one tick"
"Q0 · one tick" -> "Q1 · two ticks" -> "Q2 · four ticks"
"Q2 · four ticks" -> "Q2 · four ticks" [label="rotate"]
"Q2 · four ticks" -> "Q0 · one tick" [label="periodic boost"]
```

## Worked example

In the finite example all jobs arrive together. A needs seven ticks and B needs two. At level zero each spends one. A then spends two at level one, leaving four. B needs only one more tick and finishes before A receives its bottom-level run. No boost occurs within these nine ticks.

## Implementation

Save as `feedback.py` and run `python feedback.py` with Python 3.11 or newer.

```python
from collections import deque

queues = [deque([("A",7),("B",2)]),deque(),deque()]
quanta = (1,2,4)
clock, end = 0, {}
while any(queues):
    level = next(i for i,q in enumerate(queues) if q)
    job,left = queues[level].popleft()
    used = min(quanta[level],left)
    print(job, "level",level,clock,clock+used)
    clock += used
    if used == left:
        end[job] = clock
    else:
        queues[min(level+1,2)].append((job,left-used))
assert end == {"B":5,"A":9}
```

```text
A level 0 0 1
B level 0 1 2
A level 1 2 4
B level 1 4 5
A level 2 5 9
```

## Reading the result

Here one full turn exhausts the level allotment. Selecting a queue costs O(levels) per slice and the deques keep O(jobs) entries. For later arrivals, stop a lower-level slice when a higher-level job becomes ready. Preserve remaining allotment across this interruption. Resetting it every time can accidentally reward frequently interrupted work.

## Interview questions

### How is this different from fixed multilevel queues?

The scheduler changes membership based on observed behavior. A task can move between levels even when its original class stays the same.

### What happens if boosts are too frequent?

CPU-intensive tasks repeatedly return to the top, increasing competition for short jobs. With very rare boosts, long-running tasks may experience large delays.

### Does short CPU usage prove a job is interactive?

No. A background process doing frequent I/O looks similar. Measure actual service outcomes and use explicit reservations when a guaranteed share is required.

## Revision

Track level, remaining burst, quantum and cumulative allotment separately. Test the policy with arrivals, yields and sustained load.
