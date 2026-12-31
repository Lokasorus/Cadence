{"id": "cpu-cache", "p": "book", "g": "Computer architecture", "title": "Caches", "level": "Intermediate", "tags": ["Why a tiny working set can still miss", "Computer architecture"], "prerequisites": "Division, remainder and byte addresses", "related": ["hierarchy", "tlb"], "sources": {"Cache Organization | Set 1 (Introduction) - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-organization-architecture/cache-organization-set-1-introduction/", "Memory Hierarchy Design and its Characteristics - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-organization-architecture/memory-hierarchy-design-and-its-characteristics/"}, "date": "2026-12-31"}

## Why a tiny working set can still miss

A cache transfers a block of adjacent bytes called a line. To locate a byte, split its address into a line number and a byte offset. The set index selects a group of possible slots and a tag distinguishes the memory blocks that map there. A valid bit prevents uninitialized slots from appearing to contain data.

A direct-mapped cache has one slot per set. A set-associative cache can keep several tags in the same set. If the set fills, a replacement policy chooses a victim. A cold first reference is compulsory. Later misses can result from competing mappings even when the cache has enough total bytes for the working set.

A useful diagnostic holds total capacity constant while changing the mapping. If a repeated access pattern stops missing, investigate conflicts before buying more memory.

```dot
"Byte address" -> "Divide by line size"
"Divide by line size" -> {"Byte offset" "Line number"}
"Line number" -> "Select set by remainder" -> "Compare resident tags"
"Compare resident tags" -> {"Return hit" "Choose slot and fill"}
```

## Worked example

Use a 16-byte cache with four-byte lines. Addresses 0 and 16 belong to lines 0 and 4. With four direct-mapped sets both select set zero. Even though three sets sit idle, alternating the addresses evicts the previous line every time. With two sets of two ways the same two lines fit together.

## Implementation

Save as `cpu-cache.py` and run `python cpu-cache.py` with Python 3.11 or newer.

```python
def trace(addresses, ways):
    assert ways in (1, 2, 4)
    sets = [[] for _ in range(4 // ways)]
    events = []
    for address in addresses:
        line = address // 4
        tag, index = divmod(line, len(sets))
        bucket = sets[index]
        if tag in bucket:
            events.append("H")
            bucket.remove(tag)
        else:
            events.append("M")
            if len(bucket) == ways:
                bucket.pop(0)
        bucket.append(tag)
    return "".join(events)

access = [0,16,0,16,1,17]
for ways in (1,2,4):
    print(ways, trace(access,ways))
assert trace(access,1) == "MMMMMM"
assert trace(access,2) == "MMHHHH"
```

```text
1 MMMMMM
2 MMHHHH
4 MMHHHH
```

## Reading the result

Each list is ordered from least to most recently used. Hits move the tag to the end. A miss in a full set removes the oldest tag. Addresses 1 and 17 reuse previously fetched blocks. This software model costs O(accesses × ways) time and stores four tags at most. Hardware can compare ways in parallel at a cost in area and energy. The example tracks reads only.

## A second case · Caches, locality and associativity

Spatial locality means nearby addresses are likely to be used soon. Temporal locality means the same data is likely to be reused. A cache transfers whole lines and maps each line to a set. Associativity determines how many competing lines can remain in that set at once.

A 64-byte line contains sixteen four-byte integers. Reading 40 consecutive integers from a line boundary touches three lines. Reading 40 integers spaced sixteen positions apart touches 40 different lines, assuming a cold cache without prefetching.

Even a small working set can suffer conflicts when several frequently reused lines map to one set. Extra ways can reduce those conflicts at a hardware cost.

## Interview questions

### How many offset bits does a 64-byte line require?

Six because there are 64 distinct positions within a line.

### Does increasing associativity eliminate compulsory misses?

No. A first access still requires obtaining the block unless some other operation fetched it earlier.

### What changes on a write-back eviction?

If the selected line is dirty, modified data must be propagated to the next level. Buffering can hide some delay while still consuming bandwidth.

## Revision

Compute block, set and tag in that order. Distinguish missing capacity from a conflict inside one set.
