{"id": "hierarchy", "p": "book", "g": "Computer architecture", "title": "Memory hierarchy", "level": "Beginner", "tags": ["Pricing the trip to the next memory level", "Computer architecture"], "prerequisites": "Memory addresses and averages", "related": ["cpu", "cpu-cache"], "sources": {"Memory Hierarchy Design and its Characteristics - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-organization-architecture/memory-hierarchy-design-and-its-characteristics/", "Computer Organization and Architecture Tutorial - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-organization-architecture/computer-organization-and-architecture-tutorials/"}, "date": "2026-12-31"}

## Pricing the trip to the next memory level

A processor wants a small number of operands immediately but a program may use gigabytes. Registers, caches, main memory and persistent storage occupy different points in the capacity, latency and cost trade-off. Keeping recently used data nearby works because many programs reuse values and access neighbors.

A cache hit returns a requested line from that level. A miss passes the request onward and can install a copy for future accesses. Missing the first cache does not usually imply disk access. A page fault requiring storage is a different event controlled by virtual memory and the operating system.

Average memory access time weights each additional delay by the fraction of original accesses that reach it. A local L2 miss rate counts only requests presented to L2. A global miss rate uses all initial requests. Confusing the denominators can overprice main memory by an order of magnitude.

```dot
"1,000 accesses · L1" -> "900 served here"
"1,000 accesses · L1" -> "100 L2 lookups" [label="10% miss"]
"100 L2 lookups" -> "80 L2 hits"
"100 L2 lookups" -> "20 DRAM visits" [label="20% local miss"]
```

## Worked example

Assume serial lookups adding 1 ns for L1, 5 ns for L2 and 80 ns for DRAM. In 1,000 accesses the processor pays 1,000 ns for all L1 lookups, 500 ns for 100 L2 lookups and 1,600 ns for 20 DRAM visits. The average is 3.1 ns. The same answer follows from 1 + 0.10 × (5 + 0.20 × 80).

## Implementation

Save as `hierarchy.py` and run `python hierarchy.py` with Python 3.11 or newer.

```python
def average(levels):
    reach, total = 1.0, 0.0
    for name, delay, miss in levels:
        if delay < 0 or not 0 <= miss <= 1:
            raise ValueError(name)
        total += reach * delay
        print(name, f"{reach:.1%}", f"{reach*delay:.2f}")
        reach *= miss
    if reach:
        raise ValueError("missing terminal level")
    return total

cost = average([("L1",1,.1), ("L2",5,.2), ("DRAM",80,0)])
print(f"{cost:.2f} ns")
assert abs(cost - 3.1) < 1e-9
```

```text
L1 100.0% 1.00
L2 10.0% 0.50
DRAM 2.0% 1.60
3.10 ns
```

## Reading the result

The running reach probability is multiplied by each conditional miss fraction. This uses O(levels) time and constant working space. Each delay is incremental. A table giving total time from the original request would need different accounting. Real processors overlap independent loads, prefetch lines and sometimes queue behind writes. Average latency alone cannot predict throughput.

## A second case · Memory hierarchy and AMAT

Average memory access time accounts for the lookup paid on every access and the additional work paid only on misses. For multiple levels, distinguish the fraction of all requests reaching a cache from the fraction of those requests that miss there. Mixing the denominators exaggerates deeper memory traffic.

At a 5% miss rate the first design averages 1 + 0.05 × 80 = 5 ns. The alternative averages 2 + 0.05 × 40 = 4 ns. The extra lookup cost breaks even at a 2.5% miss rate.

Below that threshold the faster common case wins. Actual processors can overlap misses, so average access latency alone does not determine program runtime.

## Interview questions

### What percentage misses both caches?

Two percent. Only a tenth reach L2 and a fifth of that tenth continue.

### Would a larger L1 always help?

If access latency increases on every hit, the cost may exceed the savings from fewer misses. Recompute the weighted average.

### How can two programs with similar miss rates run at different speeds?

Independent accesses may overlap while pointer chasing serializes each next address behind a previous result. Bandwidth and queueing matter as well.

## Revision

Annotate each level with incremental delay, conditional miss rate and global reach probability before calculating an average.
