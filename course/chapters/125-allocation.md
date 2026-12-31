{"id": "allocation", "p": "book", "g": "Operating systems", "title": "Memory management", "level": "Intermediate", "tags": ["Finding space when free bytes are scattered", "Operating systems"], "prerequisites": "Byte addresses and arrays", "related": ["segments", "paging"], "sources": {"Segmentation in Operating System - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/segmentation-in-operating-system/", "Paging - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/paging-in-operating-system/", "Operating Systems: Three Easy Pieces": "https://pages.cs.wisc.edu/~remzi/OSTEP/"}, "date": "2026-12-31"}

## Finding space when free bytes are scattered

A video editor asks its allocator for a contiguous 20 KiB block. The allocator has 30 KiB free but split across two distant 15 KiB holes. Summing free bytes answers a different question from finding a usable range. External fragmentation describes space between allocations that cannot satisfy a particular contiguous request. Internal fragmentation describes space inside an allocated block that the caller cannot use.

A free list can record each hole as a start address and length. First fit walks from the beginning and accepts the first large enough hole. Best fit finds the smallest qualifying hole. Both split the chosen range and should merge adjacent holes on release. Best fit can leave tiny unusable remainders. First fit can consume the only large block needed later.

A heap allocator manages ranges of virtual addresses. A kernel frame allocator can back those ranges with scattered physical frames. Always say which layer requires contiguity.

```dot
"Request" -> "Search free list" -> {"No single fit" "Choose hole"}
"Choose hole" -> {"Allocated prefix" "Free remainder"}
"Free remainder" -> "Merge adjacent ranges on release"
```

## Worked example

The free holes are 18, 10 and 6 KiB in address order, separated by occupied regions. Requests arrive for 9 and then 17 KiB. First fit leaves 9, 10 and 6 after the first request. The next fails. Best fit leaves 18, 1 and 6, so the next request succeeds. Reversing the arrival order lets either policy satisfy both.

## Implementation

Save as `allocation.py` and run `python allocation.py` with Python 3.11 or newer.

```python
def allocate(requests,best):
    holes = [18,10,6]
    result = []
    for size in requests:
        choices = [i for i,h in enumerate(holes) if h >= size]
        if not choices:
            result.append(None)
            continue
        i = min(choices,key=holes.__getitem__) if best else choices[0]
        holes[i] -= size
        result.append(i)
    return result,holes

for policy in (False,True):
    print(allocate([9,17],policy))
assert allocate([9,17],False)[0] == [0,None]
assert allocate([9,17],True)[0] == [1,0]
```

```text
([0, None], [9, 10, 6])
([1, 0], [1, 1, 6])
```

## Reading the result

The code stores sizes only because no deallocation occurs. A real free list needs addresses to test whether holes touch. Building all candidate indexes costs O(holes) time and space per request. A direct first-fit scan can stop early and use constant extra space. For many size classes, segregated lists trade finer fit for faster selection.

## A second case · Segmentation and fragmentation

A segment represents a variable-length logical region, with a base and a bound for checking offsets. Allocating contiguous regions can leave free space scattered between live segments. Fixed-sized pages can occupy separate frames but round each allocation up to a whole page.

A 25 KiB request cannot occupy any single hole of 8, 16 or 24 KiB, despite 48 KiB total free. With 4 KiB pages it needs seven frames, reserving 28 KiB and leaving 3 KiB unused inside the last page.

Compaction can combine holes if live objects can move, but moving them costs time. Adjacent free holes can often be merged more cheaply.

## Interview questions

### How much internal waste comes from rounding 17 KiB to four-KiB pages?

Five pages provide 20 KiB, leaving 3 KiB unused in the final page if it cannot be shared with another allocation.

### Can compaction always solve fragmentation?

Moving live blocks requires updating references or remapping addresses. Pinned memory and unmanaged pointers can make relocation impractical.

### Does free immediately return memory to the OS?

An allocator can keep released blocks for reuse. A process's resident footprint need not drop in proportion to an application-level free.

## Revision

Track both total free space and the largest fitting interval. Compare allocation policies over a sequence of requests.
