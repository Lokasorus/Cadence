{"id": "demand", "p": "book", "g": "Operating systems", "title": "Demand paging", "level": "Intermediate", "tags": ["What happens on the first touch?", "Operating systems"], "prerequisites": "Virtual mappings and page faults", "related": ["virtual", "replacement"], "sources": {"Virtual Memory in Operating System - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/virtual-memory-in-operating-system/", "Paging - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/paging-in-operating-system/", "Operating Systems: Three Easy Pieces": "https://pages.cs.wisc.edu/~remzi/OSTEP/"}, "date": "2026-12-31"}

## What happens on the first touch?

A large e-book may be mapped long before its last chapter is read. Loading every page immediately wastes memory and delays startup. Demand paging defers obtaining a physical frame and its contents until an access actually requires them.

On a fault, the kernel consults the address-space description. An illegal address or forbidden operation cannot be fixed by reading more storage. A valid mapping can instead require zero-filled memory, a page already cached elsewhere, or a storage read. A free frame may be available. Otherwise reclaim can involve writing modified data before reuse. Once the page table and translation state are correct, the instruction can retry.

A minor fault can be resolved without reading data from storage. A major fault requires storage I/O under the usual Unix accounting distinction. Counting both as disk reads can dramatically overestimate traffic.

```dot
"Missing translation" -> "Check mapping"
"Check mapping" -> {"Invalid access" "Zero fill" "Cached file page" "Read storage"}
{"Zero fill" "Cached file page" "Read storage"} -> "Install mapping" -> "Retry instruction"
```

## Worked example

A page-sized scratch area starts empty. File page 1 is in the page cache and page 2 is on storage. Access 0, 1, 2, 2, 0. The first three references need page-table entries, but only one requires storage. The remaining two are ordinary hits.

## Implementation

Save as `demand.py` and run `python demand.py` with Python 3.11 or newer.

```python
from collections import Counter

backing = {0:"zero",1:"cached",2:"disk"}
present = set()
def access(page):
    if page not in backing:
        return "invalid"
    if page in present:
        return "hit"
    present.add(page)
    return backing[page]

trace = [access(p) for p in [0,1,2,2,0]]
print(trace)
assert Counter(trace) == {"zero":1,"cached":1,"disk":1,"hit":2}
assert access(99) == "invalid" and 99 not in present
```

```text
['zero', 'cached', 'disk', 'hit', 'hit']
```

## Reading the result

The sets model residency with no eviction. Processing n references takes expected O(n) time. The cost of a real fault depends on its path. If normal access takes 100 ns and a storage fault including restart takes 5 ms, even one such fault per 100,000 accesses adds about 50 ns on average. Convert milliseconds to nanoseconds before weighting.

```math
E[T]=(1-p)\,100+p\,5{,}000{,}000\quad\mathrm{ns}
```

## Interview questions

### Does a TLB miss always invoke the fault handler?

A page-table walk may find a present and accessible mapping. Some processors handle such walks entirely in hardware.

### When does prefetching improve matters?

Sequential readers can overlap storage with useful work. For random access, speculative pages may displace useful data while consuming bandwidth.

### What if two threads fault on the same page?

The kernel coordinates loading and checks the mapping again before installation. Otherwise it could duplicate I/O or publish inconsistent frames.

## Revision

Classify the mapping before counting the fault cost. Separate invalid access, zero fill, cached data, storage I/O and an ordinary hit.
