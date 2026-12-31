{"id": "shortest", "p": "book", "g": "Operating systems", "title": "SJF and SRTF", "level": "Intermediate", "tags": ["Should the running task yield?", "Operating systems"], "prerequisites": "Waiting time and preemption", "related": ["fcfs", "round-robin", "aging"], "sources": {"CPU Scheduling in Operating Systems - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/cpu-scheduling-in-operating-systems/", "Starvation and Aging in Operating Systems - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/starvation-and-aging-in-operating-systems/", "Operating Systems: Three Easy Pieces": "https://pages.cs.wisc.edu/~remzi/OSTEP/"}, "date": "2026-12-31"}

## Should the running task yield?

Shortest job first (SJF) chooses the smallest next CPU burst among ready jobs at a dispatch boundary. Shortest remaining time first (SRTF) also revisits that decision when a job arrives. It compares the arrival with the work still owed by the current job. Comparing against the original size can cause a nearly finished job to be displaced unnecessarily.

Why prefer short work? Consider adjacent available jobs requiring x and y ticks, x larger than y. Running x first makes the second wait x. Reversing them makes the second wait y. Their combined finish point stays fixed, so later jobs see no change. Repeating this exchange establishes the minimum total waiting order for a simultaneous batch with known bursts and no switching costs.

```dot
"New job" -> "Compare remaining times"
"Compare remaining times" -> {"Keep current on tie" "Preempt for shorter job"}
{"Keep current on tie" "Preempt for shorter job"} -> "Update remaining work"
```

## Worked example

A arrives at 0 with size 8, B at 1 with size 4 and C at 2 with size 2. Nonpreemptive SJF starts A alone. It finishes at 8, then C and B run. SRTF starts B when A has 7 left, then C when B has 3 left.

|Policy|Execution intervals|Waits A, B, C|Mean|
|---|---|---|---|
|SJF|A 0–8, C 8–10, B 10–14|0, 9, 6|5|
|SRTF|A 0–1, B 1–2, C 2–4, B 4–7, A 7–14|6, 2, 0|8/3|

## Implementation

Save as `shortest.py` and run `python shortest.py` with Python 3.11 or newer.

```python
def schedule(jobs, preempt):
    left = {k:v[1] for k,v in jobs.items()}
    now, active, end, trace = 0, None, {}, []
    while len(end) < len(jobs):
        ready = [k for k in jobs if jobs[k][0] <= now and left[k]]
        if not ready:
            now += 1
            continue
        if active is None or preempt:
            active = min(ready,key=lambda k:(left[k],k!=active,jobs[k][0],k))
        trace.append(active)
        left[active] -= 1
        now += 1
        if left[active] == 0:
            end[active] = now
            active = None
    return "".join(trace), [end[k]-a-b for k,(a,b) in jobs.items()]

jobs = {"A":(0,8),"B":(1,4),"C":(2,2)}
for preempt in (False,True):
    print(schedule(jobs,preempt))
assert schedule(jobs,True)[1] == [6,2,0]
```

```text
('AAAAAAAACCBBBB', [0, 9, 6])
('ABCCBBBAAAAAAA', [6, 2, 0])
```

## Reading the result

For positive integer bursts the loop consumes one tick at a time. With T elapsed ticks and n jobs this teaching implementation takes O(Tn). A production simulation can jump between arrivals and completions, keeping eligible jobs in a min-heap. Every forced switch has a cost. Saving one tick of waiting can be a bad exchange if the added overhead exceeds the gain.

A real scheduler usually estimates bursts. If the old prediction is 10 and the last actual burst is 4, a weighted update using half of each gives 7. More weight on recent observations reacts faster but can amplify noise.

## Interview questions

### Why not sort all jobs once?

A future job is ineligible until arrival. Sorting only by size might leave the processor waiting for work that does not yet exist.

### Can long jobs starve?

Yes. An unending supply of smaller ready jobs can defer a large one indefinitely. Aging or a guaranteed service share changes that trade-off.

### Why retain the running task on ties?

If remaining work is equal, preempting provides no advantage from the size comparison. Keeping the current job avoids an unnecessary switch.

## Revision

SJF commits for a burst. SRTF compares remaining work at arrivals. Explain the assumptions behind the exchange argument and the cost of prediction errors.
