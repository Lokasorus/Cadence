{"id": "scheduler", "p": "book", "g": "Operating systems", "title": "CPU scheduling", "level": "Beginner", "tags": ["Choosing a metric before a policy", "Operating systems"], "prerequisites": "Ready queues and CPU bursts", "related": ["fcfs", "shortest", "round-robin"], "sources": {"CPU Scheduling in Operating Systems - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/cpu-scheduling-in-operating-systems/", "Round Robin Scheduling in Operating System - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/round-robin-scheduling-in-operating-system/", "Operating Systems: Three Easy Pieces": "https://pages.cs.wisc.edu/~remzi/OSTEP/"}, "date": "2026-12-31"}

## Choosing a metric before a policy

A scheduler chooses which eligible task runs. A dispatcher restores the chosen task and transfers control. Separating these roles explains how a better choice can still lose time if it causes many expensive switches.

Response measures the time from arrival to first service. Turnaround includes the entire stay. Waiting counts the intervals spent ready. For jobs with one CPU burst and no blocking, waiting equals turnaround minus the burst. A preempted job may have excellent response yet spend a long time ready after its first slice. Throughput counts completions per unit time, whereas utilization measures the busy fraction.

A good policy starts with a service promise. A terminal needs a small delay before first feedback. A batch processor might optimize average completion. A job with a deadline may care only about the final boundary.

```dot
"Arrivals" -> "Ready queue" -> "Policy selects task" -> "Dispatch"
"Dispatch" -> "CPU burst" -> "Completion"
"CPU burst" -> "Ready queue" [label="preemption"]
```

## Worked example

A arrives at 0 needing five ticks. B arrives at 1 needing two. Run A from 0 to 2, B from 2 to 4 and A from 4 to 7. A responds immediately but waits two ticks during B. B waits one tick. The average response is 0.5 and average wait 1.5. Both finish within seven ticks.

|Interval|0–2|2–4|4–7|
|---|---|---|---|
|Running|A|B|A|
|Left after slice|3|0|0|

## Implementation

Save as `scheduler.py` and run `python scheduler.py` with Python 3.11 or newer.

```python
jobs = {"A":(0,5), "B":(1,2)}
slices = [("A",0,2),("B",2,4),("A",4,7)]
first, last, used = {}, {}, dict.fromkeys(jobs,0)
clock = 0
for name,a,b in slices:
    assert clock <= a < b and a >= jobs[name][0]
    first.setdefault(name,a)
    last[name] = clock = b
    used[name] += b-a
for name,(arrival,burst) in jobs.items():
    assert used[name] == burst
    total = last[name]-arrival
    print(name, "response",first[name]-arrival,"turnaround",total,"wait",total-burst)
assert sum(used.values()) == clock
```

```text
A response 0 turnaround 7 wait 2
B response 1 turnaround 3 wait 1
```

## Reading the result

The first dispatch is written once, the last dispatch end repeatedly. Summing slice lengths independently catches truncated traces. The pass costs O(slices + jobs) with O(jobs) extra storage. On an idle machine the elapsed clock may exceed total CPU demand. In that case divide demand by the observation interval to get useful utilization.

## A second case · FCFS and shortest job first

Waiting time excludes a job’s own execution. In a nonpreemptive queue, the first burst delays every later job. Swapping two adjacent jobs to place the shorter one first reduces their combined wait by the difference in burst lengths without changing later start times.

For bursts 12, 3 and 5, arrival order gives waits of 0, 12 and 15, averaging 9. Sorting gives waits of 0, 3 and 8, averaging 11/3. Both schedules finish at tick 20.

A scheduler rarely knows future bursts. It may estimate from history, and a poor estimate can place a long task ahead of short ones.

## Interview questions

### Can two schedules have identical throughput and different response?

If both keep a single CPU busy for the same total work they can finish the same number of jobs while giving one interactive request a much earlier first turn.

### When does waiting equal response?

With one uninterrupted burst and no blocking, all waiting precedes the first dispatch. Later preemptions break the equality.

### Why inspect percentiles?

A policy can lower the mean by repeatedly serving tiny jobs while a small number of large jobs wait an unacceptable time. Inspect the tail by job class.

## Revision

Draw the timeline first. Mark arrival, first dispatch and last finish. Account separately for ready, blocked and running intervals.
