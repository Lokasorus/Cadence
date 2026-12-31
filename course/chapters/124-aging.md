{"id": "aging", "p": "book", "g": "Operating systems", "title": "Starvation and aging", "level": "Intermediate", "tags": ["Bounding delay under repeated urgent arrivals", "Operating systems"], "prerequisites": "Priorities and FIFO order", "related": ["priority", "feedback"], "sources": {"Starvation and Aging in Operating Systems - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/starvation-and-aging-in-operating-systems/", "Operating Systems: Three Easy Pieces": "https://pages.cs.wisc.edu/~remzi/OSTEP/"}, "date": "2026-12-31"}

## Bounding delay under repeated urgent arrivals

Every minute a new high-priority report arrives. Each takes one minute. A low-ranked maintenance job is always ready and always loses. Work completes continuously, so the system is making progress even though maintenance never starts. This is starvation.

Aging increases the effective priority of waiting tasks. Define a direction and cap. Here larger numbers win, base ranks range from zero to five and a task gains one point per two full waiting ticks. At equal effective rank the oldest arrival wins. Without a fair tie rule, reaching the cap might still leave an old task permanently behind new arrivals.

A scheduler can calculate the rank from an enqueue timestamp when making a decision. It need not update every waiting record on every clock interrupt. If a task runs and returns, decide whether accumulated credit resets.

```dot
"Base rank 1" -> "Tick 2 · rank 2" -> "Tick 4 · rank 3" -> "Tick 6 · rank 4" -> "Tick 8 · rank 5"
"Tick 8 · rank 5" -> "Oldest wins tie"
```

## Worked example

Maintenance arrives at tick zero with rank 1. A rank-5 job arrives at every tick, including zero. All jobs take one tick. Maintenance loses at ticks 0 through 7. At tick 8 it reaches five and wins because it has waited longer. A promotion every four ticks would double that delay.

## Implementation

Save as `aging.py` and run `python aging.py` with Python 3.11 or newer.

```python
def first_service(period,horizon):
    waiting = [(0,1,"maintenance")]
    for now in range(horizon):
        waiting.append((now,5,"urgent"))
        def score(job):
            arrival,base,_ = job
            bonus = (now-arrival)//period if period else 0
            return min(5,base+bonus), -arrival
        winner = max(waiting,key=score)
        if winner[2] == "maintenance":
            return now
        waiting.remove(winner)
    return None

for step in [None,2,4]:
    print(step,first_service(step,20))
assert first_service(2,20) == 8
assert first_service(4,20) == 16
```

```text
None None
2 8
4 16
```

## Reading the result

None means no service during the observation window. In the strict-priority version the arrival pattern proves the wait can continue indefinitely. The model scans O(queue length) entries at each decision. Fixed priority buckets and scheduled promotion events can reduce repeated work. Real wait bounds must include jobs already ahead at the cap and the maximum time before another dispatch.

## Interview questions

### Is a blocked process starving for CPU?

A blocked task is ineligible. Raising its CPU rank may do nothing until a missing event or resource arrives.

### Why cap the priority?

A cap limits the rank range and can protect reserved classes. If an unbounded stream runs above that cap, aging alone cannot guarantee lower-class service.

### How does aging differ from priority inheritance?

Aging rewards elapsed wait. Inheritance temporarily helps a lock holder whose progress is needed by a higher-priority waiter.

## Revision

Specify promotion interval, direction, cap, tie-breaking and credit reset. Calculate the first winning dispatch under a concrete arrival pattern.
