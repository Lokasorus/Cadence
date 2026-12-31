{"id": "replacement", "p": "book", "g": "Operating systems", "title": "Page replacement", "level": "Intermediate", "tags": ["Choosing a victim when frames run out", "Operating systems"], "prerequisites": "Page faults and queues", "related": ["demand", "lru", "thrash"], "sources": {"Page Replacement Algorithms in Operating Systems - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/page-replacement-algorithms-in-operating-systems/", "Operating Systems: Three Easy Pieces": "https://pages.cs.wisc.edu/~remzi/OSTEP/"}, "date": "2026-12-31"}

## Choosing a victim when frames run out

A miss with no free frame forces a choice. FIFO evicts the page loaded earliest. LRU evicts the page whose last access is oldest. An optimal offline policy would evict the page whose next use lies farthest in the future. That last policy supplies a benchmark when a recorded trace is available, but a live OS cannot know arbitrary future references.

The key implementation difference appears on a hit. FIFO leaves the position unchanged. LRU moves the page to the recent end. That update makes exact LRU more expensive on every reference. Clock-style policies approximate recency by checking and clearing a reference bit while scanning candidate frames.

```dot
"Reference" -> {"Hit" "Fault"}
"Hit" -> {"FIFO · keep order" "LRU · refresh"}
"Fault" -> "Free frame or select victim" -> "Load newest"
```

## Worked example

Use 1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5. With three FIFO frames the first six references all fault. Loading 5 evicts 4 and leaves 1, 2, 5. The next 1 and 2 hit. Loading 3 and 4 evicts 1 and 2. The final 5 hits, giving nine faults.

With four frames the first four fill memory. Hits on 1 and 2 leave the queue unchanged. Loading 5 evicts 1, and the following 1 evicts 2. The cascade produces ten faults. Increasing capacity made this policy worse, a result known as Belady's anomaly.

## Implementation

Save as `replacement.py` and run `python replacement.py` with Python 3.11 or newer.

```python
from collections import OrderedDict

trace = [1,2,3,4,1,2,5,1,2,3,4,5]
def faults(capacity,lru):
    if capacity < 1:
        raise ValueError("positive capacity required")
    pages = OrderedDict()
    misses = 0
    for page in trace:
        if page in pages:
            if lru:
                pages.move_to_end(page)
            continue
        misses += 1
        if len(pages)==capacity:
            pages.popitem(last=False)
        pages[page] = True
    return misses

for size in [3,4,5]:
    print(size,faults(size,False),faults(size,True))
assert [faults(s,False) for s in (3,4)] == [9,10]
assert [faults(s,True) for s in (3,4)] == [10,8]
```

```text
3 9 10
4 10 8
5 5 5
```

## Reading the result

The oldest entry sits at the front. Hash lookup and ordered movement give expected O(n) processing and O(capacity) storage. With three frames LRU actually loses to FIFO on this trace. LRU's guarantee concerns how its own faults change as capacity increases. Its resident set of the k most recently used distinct pages is contained in the set for k + 1 frames.

## Interview questions

### Does minimizing faults minimize elapsed time?

Dirty victims can require writeback. Two policies with equal fault counts can have different write traffic and latency.

### Why can a scan damage LRU?

A one-time sequential pass can push an entire hot set out of the recent window. Admission control or a scan-resistant policy can help.

### How can the optimum be computed for a short trace?

On each full-cache miss inspect the remaining suffix for every resident page. Treat no future use as infinity and evict the latest next use.

## Revision

Specify whether hits change queue order. Trace capacity changes independently for each policy and distinguish theoretical guarantees from individual results.
