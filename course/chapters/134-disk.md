{"id": "disk", "p": "book", "g": "Operating systems", "title": "Disk scheduling", "level": "Intermediate", "tags": ["Distance, direction and fairness on a disk", "Operating systems"], "prerequisites": "Queues and absolute differences", "related": ["fcfs", "aging"], "sources": {"Disk Scheduling Algorithms - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/disk-scheduling-algorithms/", "Operating Systems: Three Easy Pieces": "https://pages.cs.wisc.edu/~remzi/OSTEP/"}, "date": "2026-12-31"}

## Distance, direction and fairness on a disk

A mechanical drive spends time moving the head to a cylinder, waiting for the sector to rotate underneath it and transferring data. Request ordering can reduce head travel. It can also leave an isolated request waiting while nearby requests keep arriving. Seek distance is a useful teaching proxy, though real seek time is not a linear function of distance.

FCFS respects order. Shortest seek time first (SSTF) repeatedly takes the nearest pending request. SCAN moves in one direction to a physical endpoint before reversing. LOOK reverses at the furthest outstanding request in the current direction. State which convention is used before calculating, since endpoint travel changes the total.

An SSD has no moving head. Queue depth, controller parallelism, write behavior and latency targets become more relevant than cylinder distance.

```dot
"Head at 50" -> "65" -> "90" -> "20" -> "15"
```

## Worked example

Requests arrive in order 20, 90, 15, 65 and the head starts at 50. Going up first under LOOK visits 65, 90, 20, 15. The distance is 15 + 25 + 70 + 5 = 115. FCFS travels 225. If SCAN goes to cylinder 99 before returning, its route costs 49 + 84 = 133.

|Policy|Reason to choose|Main risk|
|---|---|---|
|FCFS|Predictable arrival order|Long alternating seeks|
|SSTF|Short next movement|A distant request waits|
|LOOK|Directional grouping|Wait depends on sweep position|

## Implementation

Save as `disk.py` and run `python disk.py` with Python 3.11 or newer.

```python
def travel(start,route):
    return sum(abs(b-a) for a,b in zip([start]+route,route))

def sstf(start,requests):
    left,order = list(requests),[]
    while left:
        nxt = min(left,key=lambda x:(abs(x-start),x))
        order.append(nxt)
        left.remove(nxt)
        start = nxt
    return order

jobs = [20,90,15,65]
look = sorted(x for x in jobs if x>=50)+sorted(
    (x for x in jobs if x<50),reverse=True)
for route in [jobs,sstf(50,jobs),look]:
    print(route,travel(50,route))
assert travel(50,look)==115
assert travel(50,[])==0
```

```text
[20, 90, 15, 65] 225
[65, 90, 20, 15] 115
[65, 90, 20, 15] 115
```

## Reading the result

For this workload SSTF and upward LOOK agree by coincidence. Change the starting point to 30. SSTF chooses 20, whereas upward LOOK still chooses 65 first. Repeated linear minimum selection and removal take O(n²) time. Sorting once for a static LOOK schedule takes O(n log n). Dynamic queues need an ordered structure and an admission policy for new requests.

## A second case · Disk scheduling and seek time

On a rotating disk the head must move between tracks before data can be transferred. The sum of absolute cylinder differences is a useful approximation to movement. Nearest-request scheduling chooses the smallest next movement, while arrival order protects earlier requests from continual overtaking.

Start at cylinder 50. Visiting 20, 90, 15 and 65 costs 30 + 70 + 75 + 50 = 225 cylinders. Choosing 65, 90, 20 and 15 costs 15 + 25 + 70 + 5 = 115.

Greedy selection does not guarantee the shortest complete route. Rotational delay also matters, and a stream of nearby requests can starve distant ones.

## Interview questions

### Does SSTF minimize total distance?

It chooses the cheapest next move. Starting at 40 with requests 0, 45 and 100, it visits 45, 0, 100 for 150 units. Visiting 0, 45, 100 costs 140.

### Why might a deadline override locality?

An old distant request may already have waited beyond the intended service bound. Serving it can improve tail latency even if movement increases.

### What should a performance test report?

Include workload mix, queue depth, device type, throughput and latency percentiles. Head travel alone ignores rotation, transfer size and controller reordering.

## Revision

Write down the starting head position, direction, endpoint rule and tie-breaker. Sum distances between successive positions including the first move.
