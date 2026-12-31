{"id": "switching", "p": "book", "g": "Operating systems", "title": "Process states and context switches", "level": "Intermediate", "tags": ["Ready, running and blocked", "Operating systems"], "prerequisites": "Process records and ready queues", "related": ["pcb", "scheduler"], "sources": {"States of a Process in Operating Systems - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/states-of-a-process-in-operating-systems/", "Operating Systems: Three Easy Pieces": "https://pages.cs.wisc.edu/~remzi/OSTEP/"}, "date": "2026-12-31"}

## Ready, running and blocked

A task waiting for the CPU and a task waiting for a file both appear idle. Giving more CPU time helps only the first. Ready means eligible to execute as soon as a processor becomes available. Blocked means an event must occur first. Running means a processor is executing the thread.

Dispatch selects a ready task. Preemption returns a still-runnable task to the ready set. I/O submission may block it, and completion usually makes it ready again. A wake-up therefore need not give immediate control. A scheduler may leave the current thread running until the next decision point.

When the running identity changes, the kernel saves and restores execution state. Cache lines used by the previous thread may remain but compete with the new working set. This indirect cost can outlast the switch instructions.

```dot
"Ready" -> "Running" [label="dispatch"]
"Running" -> "Ready" [label="preempt"]
"Running" -> "Blocked" [label="wait"]
"Blocked" -> "Ready" [label="event"]
"Running" -> "Finished"
```

## Worked example

A task runs from 0 to 2, waits for a device until 7, spends three more ticks ready, then finishes after four CPU ticks. Turnaround is 14. Subtracting only CPU time gives 8, which overstates ready-queue waiting by all five ticks of I/O.

## Implementation

Save as `switching.py` and run `python switching.py` with Python 3.11 or newer.

```python
from collections import Counter

events = [(0,"running"), (2,"blocked"), (7,"ready"),
          (10,"running"), (14,"finished")]
allowed = {"running":{"blocked","ready","finished"},
           "blocked":{"ready"}, "ready":{"running"}}
spent = Counter()
for (start,state),(end,nxt) in zip(events,events[1:]):
    assert end >= start and nxt in allowed[state]
    spent[state] += end-start
print(dict(spent))
assert spent["ready"] == 3 and sum(spent.values()) == 14
```

```text
{'running': 6, 'blocked': 5, 'ready': 3}
```

## Reading the result

Charge each interval to the state at its start. The last timestamp closes the final interval. The scan is linear in events and uses one counter per state, plus the example's slice. A trace beginning midway through a wait understates total wait unless the earlier transition is known. Production diagnostics also distinguish runnable delay from time spent blocked on a lock.

## A second case · States and context switches

A timer interrupt gives the kernel an opportunity to reschedule. The dispatcher saves the current execution state and restores the next thread’s state. A preempted thread stays eligible to run, while a thread awaiting disk data cannot proceed even on an idle CPU.

Suppose a reader blocks, a calculator runs and a completion interrupt arrives. The reader becomes ready and may wait for the next scheduling decision. At 2 microseconds per switch and 75 switches in one millisecond, 150 microseconds go to switching and 850 remain.

A switch between address spaces can also disrupt cached translations. Measuring register save time alone may understate the cost.

## Interview questions

### Can a blocked task transition directly to running?

In this state model the event makes it ready and the scheduler dispatches it. The two transitions can have identical timestamps.

### Does preemption reset computation?

The saved context identifies the next instruction and live registers. The task continues after resumption, although its caches may be colder.

### How can you tell which optimization to try?

High ready time suggests CPU contention. High blocked time calls for identifying the device or dependency. Aggregate utilization can hide either pattern on a multicore machine.

## Revision

Account for each nonoverlapping interval exactly once. Separate service, ready delay and event waits before interpreting turnaround.
