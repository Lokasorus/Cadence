{"id": "fcfs", "p": "book", "g": "Operating systems", "title": "FCFS", "level": "Beginner", "tags": ["The convoy effect", "Operating systems"], "prerequisites": "Arrival and burst times", "related": ["scheduler", "shortest"], "sources": {"CPU Scheduling in Operating Systems - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/cpu-scheduling-in-operating-systems/", "InterviewBit · Operating systems": "https://www.interviewbit.com/blog/web-stories/test-your-skills-with-these-operating-system-mcqs/", "Operating Systems: Three Easy Pieces": "https://pages.cs.wisc.edu/~remzi/OSTEP/"}, "date": "2026-12-31"}

## The convoy effect

First-come, first-served (FCFS) orders eligible jobs by the moment they enter the ready queue. In the basic nonpreemptive version a running job keeps the processor until it blocks or completes. Think of a single checkout line where nobody can swap places even if one customer has a full cart.

The order is predictable without knowing the next CPU burst. That simplicity has a cost. A long calculation can hold up several short jobs that would otherwise submit I/O and let devices work concurrently. This convoy effect can reduce device utilization as well as increase response time.

For a sorted sequence, start each job at the later of its arrival and the previous finish. The maximum handles idle intervals. A tie needs a documented rule. Here equal arrivals keep input order.

```dot
"Arrive" -> "Join tail" -> "Wait for head" -> "Run until release"
"Run until release" -> {"Done" "I/O wait"}
"I/O wait" -> "Join tail"
```

## Worked example

Take A at time 2 needing 6 ticks, B at time 3 needing 1 and C at time 3 needing 2. The CPU is idle until time 2. A finishes at 8. B then waits five ticks despite needing only one. C starts at 9 and waits six.

|Job|Start|End|Wait|Turnaround|
|---|---:|---:|---:|---:|
|A|2|8|0|6|
|B|8|9|5|6|
|C|9|11|6|8|

Total useful work is 9 ticks. Utilization over [0,11) is 9/11, while utilization measured from the first arrival is 100%.

## Implementation

Save as `fcfs.py` and run `python fcfs.py` with Python 3.11 or newer.

```python
def fcfs(jobs):
    now, rows = 0, []
    for name,arrival,size in sorted(jobs,key=lambda x:x[1]):
        if arrival < 0 or size <= 0:
            raise ValueError("invalid job")
        start = max(now,arrival)
        now = start+size
        rows.append((name,start,now,start-arrival,now-arrival))
    return rows

rows = fcfs([("A",2,6),("B",3,1),("C",3,2)])
for row in rows:
    print(*row)
assert sum(row[3] for row in rows) == 11
assert fcfs([]) == []
assert fcfs([("X",10,1)])[0][1] == 10
```

```text
A 2 8 0 6
B 8 9 5 6
C 9 11 6 8
```

## Reading the result

Sorting costs O(n log n) time. An already ordered arrival stream permits O(n) total processing and constant scheduling state beyond the output. The stable sort is important. Sorting tuples directly would break ties by name. If C precedes B the total wait rises from 11 to 12 because B now sits behind a longer job.

## Interview questions

### Why can FCFS feel unfair even though it respects order?

It treats position as the only entitlement. A one-tick request can wait behind a hundred-tick burst, so the slowdown relative to its own service demand can be enormous.

### Can later arrivals starve an earlier job?

Under strict FIFO with finite work ahead and continuing CPU progress, later arrivals stay behind it. That guarantee does not provide a useful upper bound without a bound on the work ahead.

### How does blocking affect queue order?

The task leaves the ready set. After its event it normally joins at the tail for its next burst. Using its original process creation time would implement a different policy.

## Revision

Use start = max(arrival, previous finish). Preserve ties, include idle time and check whether short I/O-bound jobs wait behind long calculations.
