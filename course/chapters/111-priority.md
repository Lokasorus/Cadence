{"id": "priority", "p": "book", "g": "Operating systems", "title": "Priority scheduling", "level": "Intermediate", "tags": ["Priority is a policy, not a duration", "Operating systems"], "prerequisites": "Ready queues and integer ordering", "related": ["aging", "multiqueue"], "sources": {"CPU Scheduling in Operating Systems - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/cpu-scheduling-in-operating-systems/", "Starvation and Aging in Operating Systems - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/starvation-and-aging-in-operating-systems/", "Operating Systems: Three Easy Pieces": "https://pages.cs.wisc.edu/~remzi/OSTEP/"}, "date": "2026-12-31"}

## Priority is a policy, not a duration

A music player has a refill request, a cover-image download and a background scan. Sorting by burst length misses the cost of a late refill. A priority scheduler orders ready tasks by importance, allowing an urgent request to run before a short but optional one.

State the convention. Here a smaller number means higher priority. Priorities are static, equal ranks use FIFO order and the running burst cannot be preempted. In a preemptive variant an urgent arrival can interrupt a lower-ranked task. Neither approach helps if the urgent job is blocked on a resource.

Priority inversion occurs when a low-priority holder needs CPU time to release a lock required by a high-priority waiter. Independent medium-priority work can keep the holder off the CPU. Priority inheritance temporarily raises the holder's effective priority so it can finish the critical section.

```dot
"High waits for lock" -> "Low owns lock"
"Medium runs" -> "Low delayed"
"Low owns lock" -> "Inherit high priority" -> "Release lock" -> "High resumes"
```

## Worked example

A scan starts at 0 with rank 4 and burst 4. A refill of rank 1 arrives at 1, followed by two rank-2 jobs at time 2. The scan is nonpreemptive. At time 4 all three waiting jobs have arrived, so the refill wins and the rank-2 pair preserve arrival sequence.

## Implementation

Save as `priority.py` and run `python priority.py` with Python 3.11 or newer.

```python
from heapq import heappush, heappop

jobs = [(0,4,4,"scan"),(1,1,1,"audio"),(2,2,2,"image"),(2,2,1,"tags")]
jobs.sort(key=lambda x:x[0])
heap, order, now, i = [], [], 0, 0
while heap or i < len(jobs):
    if not heap:
        now = max(now,jobs[i][0])
    while i < len(jobs) and jobs[i][0] <= now:
        arrival,rank,size,name = jobs[i]
        heappush(heap,(rank,i,size,name))
        i += 1
    rank,seq,size,name = heappop(heap)
    print(name,now,now+size)
    order.append(name)
    now += size
assert order == ["scan","audio","image","tags"]
```

```text
scan 0 4
audio 4 5
image 5 7
tags 7 8
```

## Reading the result

The heap compares rank then the unique insertion sequence. Using burst length as the second field would let tags jump ahead of image. Each job enters and leaves the heap once, producing O(n log n) total time and O(n) space. Recomputing effective priorities during a wait requires an update mechanism. Mutating a field without repairing heap order can return a stale winner.

## Interview questions

### How soon can the refill run with preemption?

At tick 1 if scheduling overhead is ignored and the refill is runnable. Its rank cannot interrupt an operation that the kernel must finish atomically.

### Is priority inversion the same as starvation?

Inversion describes a dependency on a lower-ranked holder. Starvation can occur without a lock when the same task loses every dispatch decision.

### Can inheritance fix a circular wait?

Raising priority cannot make a blocked participant release resources. A lock ordering rule or a recovery protocol addresses the cycle itself.

## Revision

Declare rank direction, tie order and preemption points. Trace dependencies as well as the ready queue when an urgent task misses its deadline.
