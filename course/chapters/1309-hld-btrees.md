{"id": "hld-btrees", "p": "system", "g": "Databases", "title": "B-trees and B+ trees", "level": "Intermediate", "tags": ["Count page visits for a point lookup and a range scan", "Databases"], "prerequisites": "Sorted arrays, binary search and database pages", "related": ["hld-db-index", "hierarchy"], "sources": {"PostgreSQL: Documentation: 19: 65.1. B-Tree Indexes": "https://www.postgresql.org/docs/current/btree.html", "Database File Format": "https://www.sqlite.org/fileformat2.html", "Query Planning": "https://www.sqlite.org/queryplanner.html"}, "date": "2026-12-31"}

## Count page visits for a point lookup and a range scan

Suppose a billion indexed keys live on storage. A balanced binary tree needs roughly thirty comparisons along a path. If every comparison requires a different random page read, the physical cost can dominate the query. Database trees use pages containing many separators. Reading one internal page narrows the search to one of many child ranges.

A classical B-tree can keep record entries in internal nodes as well as leaves. A common B+ tree organization uses internal separators for navigation and keeps the record entries or row references at the leaves. Linked leaves support ordered traversal after a single descent. Implementations differ in their separator conventions, page formats and sibling links. Production systems often use the broader name B-tree for several related layouts.

```dot
"Binary choice" -> {"Lower half" "Upper half"}
"Lower half" -> {"First quarter" "Second quarter"}
```

## Connect page layout to an API

A statement endpoint `GET /accounts/{id}/entries?from=…&until=…` reads `entry(account,time,id,amount)` through a composite index. Confirm the caller owns the account before reading. The server seeks to the first key in the requested range and walks forward until the upper bound or page limit. A new entry inserts a leaf key and row reference. When a page fills, a split can create a separator in the parent. Splits can propagate through several levels.

For the diagram, separators are the smallest keys in right-hand children. With separators 30 and 60, equality to 30 goes to the middle leaf. The program uses the same convention. Getting equality wrong can lose exactly the first record of every leaf.

```dot
"Root: 30 and 60" -> {"10 20" "30 40 50" "60 70"}
"10 20" -> "30 40 50" [label="next"]
"30 40 50" -> "60 70" [label="next"]
{rank=same; "10 20"; "30 40 50"; "60 70"}
```

## Worked example

Assume an 8,192-byte page with 128 bytes of fixed overhead and 32 bytes per leaf entry. A full leaf can hold 252 entries. At a conservative 200 effective entries per leaf, one billion keys need five million leaves or 40.96 GB of leaf pages. With effective internal fan-out 200, the levels above contain 25,000 pages, then 125, then one root. A point lookup crosses four index levels before any separate row fetch.

At 2,000 reads/s four cold index pages each imply 8,000 page fetches/s or about 65.5 MB/s. Upper levels often stay cached. The program calculates the level counts and performs a small two-level range lookup over ordered leaf arrays.

## Implementation

Save as `hld-btrees.py` and run `python hld-btrees.py` with Python 3.11 or newer.

```python
from bisect import bisect_left, bisect_right

def levels(keys, entries, fanout):
    if keys < 1 or entries < 1 or fanout < 2:
        raise ValueError("invalid layout")
    pages = [(keys + entries - 1) // entries]
    while pages[-1] > 1:
        pages.append((pages[-1] + fanout - 1) // fanout)
    return pages

leaves = [[10,20],[30,40,50],[60,70]]
separators = [page[0] for page in leaves[1:]]

def scan(low, high):
    if low >= high:
        return []
    child = bisect_right(separators, low)
    slot = bisect_left(leaves[child], low)
    result = []
    while child < len(leaves):
        page = leaves[child]
        for i in range(slot, len(page)):
            if page[i] >= high:
                return result
            result.append(page[i])
        child += 1
        slot = 0
    return result

print(levels(10**9, 200, 200))
print(scan(30, 70))
flat = sum(leaves, [])
for lo in range(81):
    for hi in range(81):
        assert scan(lo, hi) == [v for v in flat if lo <= v < hi]
print("range checks", 81**2)
```

```text
[5000000, 25000, 125, 1]
[30, 40, 50, 60]
range checks 6561
```

## Reading the result

The scan includes 30 and excludes 70. Binary search at the root sends equality right. Binary search inside the leaf finds the first entry at least as large as the lower bound. Moving to the adjacent array models following a leaf link. The exhaustive boundary checks include empty and reversed ranges. The exercise models lookup on a fixed tree, without implementing insertion or crash recovery.

A range read needs a descent proportional to tree height plus the number of leaf pages touched. Returning k rows also costs O(k) in output work. Observe buffer hits, page splits, occupancy and random row fetches. Use the database engine's concurrency and recovery mechanisms to preserve structure through concurrent splits and failures.

## Interview questions

### Why does a wider key affect performance?

Wider separators reduce fan-out and wider leaves hold fewer entries. This increases page count, cache pressure and sometimes tree height. Prefix compression or a smaller stable key may help.

### Does a linked leaf guarantee sequential disk access?

It provides logical ordering. Physical pages can be scattered after splits. Measure actual read locality and cache behavior before estimating sequential bandwidth.

### How can a lookup require more reads than the tree height?

A secondary index may store a row locator or primary key. Retrieving noncovered values can require additional table pages or a second tree traversal. Large payloads can also occupy overflow pages.

## Revision

Count page fan-out, leaf occupancy and payload fetches separately. Test separator equality and exclusive upper bounds on range queries.
