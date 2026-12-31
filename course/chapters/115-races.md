{"id": "races", "p": "book", "g": "Operating systems", "title": "Races and critical sections", "level": "Intermediate", "tags": ["When two successful updates produce one result", "Operating systems"], "prerequisites": "Threads and shared variables", "related": ["mutex", "workers"], "sources": {"Race condition - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/race-condition-in-operating-systems/", "threading — Thread-based parallelism — Python 3.15.3 documentation": "https://docs.python.org/3/library/threading.html", "Operating Systems: Three Easy Pieces": "https://pages.cs.wisc.edu/~remzi/OSTEP/"}, "date": "2026-12-31"}

## When two successful updates produce one result

Two study timers finish at almost the same time. Each adds one minute to a shared total. The application shows one minute. Even when an individual load or store is indivisible, the sequence of reading, computing and writing can overlap another sequence.

A race condition means correctness depends on relative timing. A critical section covers the operations that must appear indivisible to other participants. The exact boundary follows the invariant. For a bank of counters whose sum must remain constant, moving one unit requires protecting both the decrement and the increment together.

In languages such as C++, conflicting unsynchronized non-atomic accesses can have undefined behavior. The example below enumerates a small abstract machine with sequentially consistent individual steps. It does not rely on provoking a runtime data race.

```dot
"Total 0" -> {"A reads 0" "B reads 0"}
"A reads 0" -> "A writes 1"
"B reads 0" -> "B writes 1"
{"A writes 1" "B writes 1"} -> "Final total 1"
```

## Worked example

Each worker must load before storing. Choose two of four positions for A and give the rest to B. Six schedules preserve both workers' local order. Only AABB and BBAA complete one update before the next load. All four other schedules lose an increment.

## Implementation

Save as `races.py` and run `python races.py` with Python 3.11 or newer.

```python
from itertools import combinations
from collections import Counter

def run(order):
    saved = {}
    total = 0
    for worker in order:
        if worker in saved:
            total = saved[worker]+1
        else:
            saved[worker] = total
    return total

counts = Counter()
for positions in combinations(range(4),2):
    order = "".join("A" if i in positions else "B" for i in range(4))
    result = run(order)
    print(order,result)
    counts[result] += 1
assert counts == {1:4,2:2}
```

```text
AABB 2
ABAB 1
ABBA 1
BAAB 1
BABA 1
BBAA 2
```

## Reading the result

The dictionary models private registers. The shared total changes only at a store. Enumerating schedules makes the bug reproducible without sleeps. Six orders describe possibilities, not probabilities. Real scheduling is influenced by execution time, preemption and hardware. Exhaustive exploration grows combinatorially as workers and steps increase.

## A second case · Race conditions and atomic increments

Even if separate loads and stores are atomic, incrementing requires a single indivisible read, compute and write operation to preserve updates. Atomic fetch-add returns the prior value and assigns one position to each successful update in that variable’s modification order.

Four workers load zero before any store. They each compute one and store it. Three contributions disappear. With fetch-add the returned values can be assigned to workers in any order, but together they are 0, 1, 2 and 3.

A relaxed atomic counter can count events. Publishing associated data to another thread needs an appropriate synchronization relationship as well.

## Interview questions

### Would locking only the final store repair this?

Both workers could still calculate from the same stale value. Protect the entire read-modify-write or use an atomic increment with the required semantics.

### Can a race exist without two threads writing the same memory?

Two processes can both check that a filename is absent and try to create it. An atomic exclusive-create operation moves the decision into the file system.

### How do you choose a useful test?

Force the risky ordering with a controlled barrier in a test harness, then verify the invariant on the final state. A passing stress run alone does not rule out other schedules.

## Revision

Find the read that justified a decision and the write that committed it. Ask what another participant could change between them.
