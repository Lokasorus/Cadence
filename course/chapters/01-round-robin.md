{"id":"round-robin","p":"book","g":"Operating systems","title":"Round robin and preemption","level":"Beginner","tags":["CPU","scheduling","Gantt chart"],"prerequisites":"Processes and a FIFO queue","related":["rank"],"sources":{"GeeksforGeeks · Round robin":"https://www.geeksforgeeks.org/operating-systems/round-robin-scheduling-in-operating-system/","InterviewBit · OS questions":"https://www.interviewbit.com/operating-system-interview-questions/?amp=1"},"date":"2026-12-31"}

## Why a timer matters

Suppose a compiler has nine milliseconds of work left. A terminal needs only one millisecond to echo a character. A first-come, first-served scheduler (FCFS) lets the compiler finish its CPU burst before the terminal runs. Users can feel a delay even on a processor that never sits idle. Utilization answers how busy the processor is. **Response time** asks how long a ready job waited for its first turn.

Round robin gives each ready job a turn of at most one **quantum**. Think of one microphone and a line of speakers. A speaker who finishes early hands it straight back. Someone with more to say goes to the end of the line. The crucial mechanism is preemption. A timer lets the kernel regain control even when a program never volunteers to yield.

## What the scheduler stores

The queue holds references to runnable tasks. A process blocked on disk I/O is absent until the operation completes. A dispatch restores the chosen task's execution state. At expiry the kernel can save registers and the next instruction address, move an unfinished task to the tail and dispatch the head. A timer interrupt can return to the same task if nobody else is ready. Counting slices as switches between distinct tasks overstates overhead in that case.



```dot
"Arrive" -> "Ready queue"
 "Ready queue" -> "Running"
 "Running" -> "Finished"
 "Running" -> "Blocked on I/O"
 "Running" -> "Time slice expires" -> "Ready queue"
 "Blocked on I/O" -> "Ready queue"
```



For the calculation below, assume one CPU, no blocking, zero dispatch overhead and integer time. At a boundary, enqueue all newly arrived jobs before the expired task. This tie rule matters. Reversing it can change first response without changing the total work.

## Worked example

A and B arrive at time 0 with bursts 5 and 3. C arrives at time 2 with burst 1. Set the quantum to 2. A uses the first interval. B was already waiting, so the queue at time 2 becomes B, C, A. B runs for two ticks and rejoins behind A. C needs only one tick, freeing the CPU at time 5.

```text
0     2     4  5     7  8  9
|  A  |  B  | C|  A  | B| A|
```

Turnaround is completion minus arrival. Waiting equals turnaround minus CPU time here because there is no blocked time. Response equals first dispatch minus arrival.

|Job|First|Finish|Response|Turnaround|Wait|
|---|---:|---:|---:|---:|---:|
|A|0|9|0|9|4|
|B|2|8|2|8|5|
|C|4|5|2|3|2|

Average waiting is 11/3 ticks. Under FCFS, A finishes at 5, B at 8 and C at 9. Average waiting is also 11/3, yet C first runs six ticks after arrival instead of two. A mean can hide exactly the latency a user cares about.

## Implementation

Save as `rr.py` and run `python rr.py` with Python 3. The input order breaks ties for simultaneous arrivals. We jump across an idle interval instead of simulating empty ticks.

```python
from collections import deque

def schedule(jobs, quantum):
    if quantum <= 0:
        raise ValueError("quantum must be positive")
    pending = deque(sorted(jobs, key=lambda row: row[1]))
    ready, trace, first, end = deque(), [], {}, {}
    left = {name: burst for name, _, burst in pending}
    if len(left) != len(pending) or any(a < 0 or b <= 0 for _, a, b in pending):
        raise ValueError("unique names, nonnegative arrivals, positive bursts required")
    now = 0
    def admit():
        while pending and pending[0][1] <= now:
            ready.append(pending.popleft()[0])
    while pending or ready:
        if not ready:
            now = max(now, pending[0][1])
            admit()
        name = ready.popleft()
        first.setdefault(name, now)
        size = min(quantum, left[name])
        trace.append((name, now, now + size))
        now += size
        left[name] -= size
        admit()
        if left[name]:
            ready.append(name)
        else:
            end[name] = now
    return trace, first, end

jobs = [("A", 0, 5), ("B", 0, 3), ("C", 2, 1)]
trace, first, end = schedule(jobs, 2)
assert first == {"A": 0, "B": 2, "C": 4}
assert end == {"A": 9, "B": 8, "C": 5}
assert schedule([("X", 7, 1)], 4)[0] == [("X", 7, 8)]
assert schedule([], 2)[0] == []
print(" ".join(f"{name}:{a}-{b}" for name, a, b in trace))
```

```text
A:0-2 B:2-4 C:4-5 A:5-7 B:7-8 A:8-9
```

## Cost and tuning

Each pass removes one job, consumes at least one tick and either finishes it or returns it once. The sum of remaining bursts falls strictly. The first-dispatch map uses `setdefault` because updating it every turn would measure the last start instead of response.

For n jobs and S slices, sorting costs O(n log n) and the loop costs O(n + S). The trace adds O(S) storage to O(n) bookkeeping. If a switch takes c ticks and each full quantum q ends with a switch, useful time approaches q/(q+c). At q = 2 ms and c = 0.1 ms that is about 95.2%. At q = 0.2 ms it drops to 66.7%. These estimates assume CPU-bound jobs and a constant switching cost. Cache disruption can change the result.

## Interview questions

### Can a job starve?

With a finite number of jobs ahead, a positive quantum and FIFO insertion, each job ahead gets at most one turn before this job runs. A strict higher-priority queue that always stays busy breaks that guarantee.

### What bound can you give for response?

If k tasks are ahead, including the current one, a newly appended job waits at most k quanta plus dispatch costs under these assumptions. An I/O completion placed at the front or higher priority work can invalidate the bound.

### Does a smaller quantum always improve turnaround?

No. Short jobs may start sooner, but long jobs run in more fragments. Add switching costs and even the final completion time can grow. Compare response percentiles and throughput on a representative workload.

## Revision

Write down the boundary rule before drawing a Gantt chart. Advance by the smaller of the quantum and remaining burst. Record first start once, completion once, and verify that the lengths of all busy intervals sum to the total CPU demand.
