{"id": "thrash", "p": "book", "g": "Operating systems", "title": "Thrashing", "level": "Advanced", "tags": ["When more workers finish less work", "Operating systems"], "prerequisites": "Page replacement and locality", "related": ["demand", "replacement"], "sources": {"Virtual Memory in Operating System - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/virtual-memory-in-operating-system/", "Page Replacement Algorithms in Operating Systems - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/page-replacement-algorithms-in-operating-systems/", "Operating Systems: Three Easy Pieces": "https://pages.cs.wisc.edu/~remzi/OSTEP/"}, "date": "2026-12-31"}

## When more workers finish less work

A service starts additional workers because CPU utilization looks low. Each worker spends much of its time waiting for pages. More workers increase the total active memory footprint, causing even more evictions. The feedback loop can drive throughput down as the application spends its time rediscovering data it recently had.

A working set is the set of distinct pages referenced over a chosen recent interval. An interval that is too short misses cyclic reuse. One that is too long includes earlier phases that no longer matter. Estimate simultaneous demand by taking the union of active sets when pages are shared.

Thrashing describes sustained, excessive paging that leaves little useful progress. High fault counts during a first pass can instead be ordinary compulsory misses. Compare repeated passes and completed work.

```dot
"Admit more work" -> "Working sets exceed frames" -> "Frequent eviction" -> "More time waiting" -> "Low useful CPU" -> "Admit more work"
```

## Worked example

Two workers alternate accesses to private three-page sets. In order they touch A1, B1, A2, B2, A3, B3. With five LRU frames each return follows five other distinct references, so the desired page has just been evicted. With six frames only the first cycle faults. Grouping each worker's four loops together lets even five frames retain the active three pages.

## Implementation

Save as `thrash.py` and run `python thrash.py` with Python 3.11 or newer.

```python
from collections import OrderedDict

def measure(stream,capacity):
    cache = OrderedDict()
    misses = 0
    for p in stream:
        if p not in cache:
            misses += 1
            if len(cache) == capacity:
                cache.popitem(last=False)
        cache[p] = True
        cache.move_to_end(p)
    return misses

mixed = ["A1","B1","A2","B2","A3","B3"]*4
grouped = ["A1","A2","A3"]*4 + ["B1","B2","B3"]*4
counts = [measure(mixed,5),measure(mixed,6),measure(grouped,5)]
print(counts)
assert counts == [24,6,6]
```

```text
[24, 6, 6]
```

## Reading the result

Same useful references, different locality. The ordered dictionary models exact LRU in expected linear trace time. Grouping restores reuse but delays the second worker's first result. An actual system must weigh latency against throughput. Reduce admission pressure, improve access order or add memory after verifying the active set estimate. Replacing the policy alone cannot hold six simultaneously needed pages in five frames.

## A second case · Demand paging and thrashing

Demand paging loads a page only when it is referenced. A fault handler locates or creates its contents, finds a frame, updates the mapping and restarts the faulting instruction. Thrashing occurs when useful pages are being evicted so frequently that most time goes into servicing faults.

Assume disjoint working sets. Ten workers touch eight pages each. At 64 frames there is room for eight full working sets, leaving a 16-page deficit. Suspending two workers could let the remaining eight reuse their pages between iterations.

A high fault rate immediately after startup can be normal. Look for sustained faults together with low useful progress before diagnosing thrashing.

## Interview questions

### Which measurements would you collect?

Track major faults, reclaim activity, storage waits and completed requests over the same time window. Compare them before and after reducing concurrency.

### Why can a process with a large virtual size behave well?

Only the pages it touches repeatedly need to stay resident. A sparsely accessed reserved range need not create a large working set.

### Does local replacement solve the whole problem?

It can prevent one worker from taking every other worker's frames. A worker whose own budget is below its active set can still thrash.

## Revision

Measure reuse distance and useful throughput across repeated passes. A small change in frame count or ordering can cross a sharp locality threshold.
