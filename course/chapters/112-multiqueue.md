{"id": "multiqueue", "p": "book", "g": "Operating systems", "title": "Multilevel queue", "level": "Intermediate", "tags": ["Separate queues for separate service contracts", "Operating systems"], "prerequisites": "Priority and round robin", "related": ["priority", "feedback"], "sources": {"CPU Scheduling in Operating Systems - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/cpu-scheduling-in-operating-systems/", "Starvation and Aging in Operating Systems - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/starvation-and-aging-in-operating-systems/", "Operating Systems: Three Easy Pieces": "https://pages.cs.wisc.edu/~remzi/OSTEP/"}, "date": "2026-12-31"}

## Separate queues for separate service contracts

A lab machine runs terminal sessions and long grading jobs. A multilevel queue scheduler classifies each job on admission. The job keeps its class throughout this model. A queue may use round robin internally while another uses FIFO. The policy between queues determines which class gets the CPU next.

Strict class priority minimizes interference with the top class but can freeze the batch queue. A weighted cycle reserves opportunities for each class. A work-conserving scheduler lends unused slots to another ready class. Permanent reservations that sit idle can waste capacity even when useful work exists.

```dot
"Classify on admission" -> {"Interactive queue" "Batch queue"}
{"Interactive queue" "Batch queue"} -> "Select class by weighted cycle" -> "Dispatch one tick"
```

## Worked example

Reserve three of every four ticks for interactive work. A and B each need two ticks. X needs four. Rotate A and B after each tick. The first cycle gives A, B, A, X. B finishes at tick 5. With no interactive jobs left, X borrows the two unused interactive slots and finishes in the final batch slot.

## Implementation

Save as `multiqueue.py` and run `python multiqueue.py` with Python 3.11 or newer.

```python
from collections import deque

queues = {"I":deque([("A",2),("B",2)]), "B":deque([("X",4)])}
trace = []
while any(queues.values()):
    preferred = "IIIB"[len(trace)%4]
    other = "B" if preferred == "I" else "I"
    q = queues[preferred] or queues[other]
    name,left = q.popleft()
    trace.append(name)
    if left > 1:
        q.append((name,left-1))
print("".join(trace))
assert "".join(trace) == "ABAXBXXX"
```

```text
ABAXBXXX
```

## Reading the result

Each queue operation is constant time. The schedule uses O(T) time and trace space over T busy ticks. The preferred class is selected by cycle position even when it borrows capacity. Weighted shares describe periods when both queues are backlogged. They do not impose an upper limit when a class has the machine to itself.

## Interview questions

### Does every terminal get three quarters of the CPU?

The share belongs to the class. With three permanently active terminals and equal internal sharing, each averages one quarter of total capacity.

### Why count time instead of completed jobs?

A batch job may require hours while a terminal request requires milliseconds. Equal completion counts would allocate wildly different amounts of CPU time.

### When is permanent classification a poor fit?

A compiler may alternate between responding to user commands and a long optimization phase. Feedback queues can adapt to the observed bursts instead of relying on the initial label.

## Revision

Write two rules, one for choosing a class and one for picking a member. Specify what happens to unused reservations.
