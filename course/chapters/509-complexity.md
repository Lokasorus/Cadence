{"id": "complexity", "p": "book", "g": "Computer architecture", "title": "Time and space complexity", "level": "Beginner", "tags": ["Counting work by shrinking the search interval", "Computer architecture"], "prerequisites": "Sorted arrays and integer division", "related": ["structures", "cpu-cache"], "sources": {"Time Complexity with Simple Examples - GeeksforGeeks": "https://www.geeksforgeeks.org/dsa/understanding-time-complexity-simple-examples/", "bisect — Array bisection algorithm — Python 3.15.3 documentation": "https://docs.python.org/3/library/bisect.html"}, "date": "2026-12-31"}

## Counting work by shrinking the search interval

A timetable stores sorted departure minutes. A traveler asks for the first departure at or after a target, including the earliest entry among duplicates. A linear scan can stop on the first qualifying item. Binary search saves comparisons by discarding a region that cannot contain the boundary.

Maintain a half-open candidate interval [lo, hi). Every item before lo is too small and every item from hi onward qualifies. If the middle item is too small, discard it and everything earlier. If it qualifies, it might be the first such item, so move hi to that index. At equality the search must still explore the earlier half.

Big O describes an asymptotic upper bound. A tight worst-case bound for this search on a random-access array is Θ(log n) comparisons as n grows. The iterative form stores a few indices, so its auxiliary space is constant in the usual word model.

```dot
"Interval [0, 6)" -> "mid 3 · 20 qualifies"
"mid 3 · 20 qualifies" -> "Interval [0, 3)"
"Interval [0, 3)" -> "mid 1 · 12 too small"
"mid 1 · 12 too small" -> "mid 2 · 20 qualifies" -> "Answer 2"
```

## Worked example

For [5, 12, 20, 20, 27, 41], find 20. Comparing index 3 first shows that an answer exists at or before 3. Index 1 is too small, so the lower bound becomes 2. Index 2 qualifies and both limits meet. A target after 41 returns 6, a valid insertion position outside the existing elements.

## Implementation

Save as `complexity.py` and run `python complexity.py` with Python 3.11 or newer.

```python
from bisect import bisect_left

def boundary(a, target):
    lo, hi, count = 0, len(a), 0
    while lo < hi:
        mid = lo + (hi-lo)//2
        count += 1
        if a[mid] < target:
            lo = mid + 1
        else:
            hi = mid
    return lo, count

times = [5,12,20,20,27,41]
for key in (0,20,21,42):
    index, count = boundary(times,key)
    print(key, index, count)
    assert index == bisect_left(times,key)
assert boundary([],20) == (0,0)
```

```text
0 0 3
20 2 3
21 4 3
42 6 2
```

## Reading the result

Each comparison reduces the remaining interval to at most half its previous size. More precisely the maximum comparison count is zero for an empty array and floor(log₂ n) + 1 for positive n. The counter measures comparisons rather than wall time. A search over strings can spend additional time comparing long common prefixes. Creating sliced subarrays would add copying and storage costs.

## Interview questions

### Does binary search make insertion logarithmic?

Finding the position takes logarithmic comparisons, but shifting a suffix of a contiguous list may cost linear time.

### What if the data arrives unsorted for one query?

Sorting solely for one query can dominate the work. A single pass tracking the smallest qualifying value may be cheaper.

### Does a logarithmic bound guarantee faster execution on a tiny array?

Fixed overhead and memory access patterns matter. Measure representative inputs after establishing correctness and growth rates.

## Revision

State the input size, counted operation and memory model. Prove both the interval invariant and the decrease in its length.
