{"id": "smells", "p": "lld", "g": "Principles", "title": "Code smells", "level": "Intermediate", "tags": ["Investigate a parameter list before changing it", "Principles"], "prerequisites": "Value types and conditionals", "related": ["coupling", "refactoring"], "sources": {"Code Smells": "https://refactoring.guru/refactoring/smells", "Extract Method": "https://refactoring.guru/extract-method"}, "date": "2026-12-31"}

## Investigate a parameter list before changing it

An event system passes startHour, startMinute, endHour, endMinute and a boolean through a chain of methods. Several callers swap the middle arguments. One validates the minute range and another checks only the hours. A long parameter list and repeated groups of primitive values are clues that a domain concept may be missing.

A code smell suggests investigation. It does not establish a defect by itself. Look for actual evidence such as recurring bugs, repeated validation or edits that touch several callers together. Here the four numbers consistently form a same-day interval. A value type can give them names and enforce the relationship once.

Define a half-open interval. The start is included and the end is excluded. Two adjacent events can therefore use the same room without overlapping. Reject reversed or empty intervals and let the end be midnight at minute 1440. Treat a cross-day event as a different requirement.

```dot
"Four primitive inputs" -> "Validate time units"
"Validate time units" -> "Interval value"
"Interval value" -> {"Overlap query" "Duration query"}
```

## Worked example

A room is booked from 09:00 to 10:00. A second event from 10:00 to 11:00 touches the endpoint but shares no minute. A third starts at 09:59 and ends at 10:10, so one minute overlaps. Comparing both endpoints with inclusive inequalities would incorrectly reject the second booking.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <cassert>
#include <iostream>
#include <stdexcept>
class Interval {
    int start, end;
public:
    Interval(int a,int b) : start(a), end(b) {
        if (a<0 || b>1440 || a>=b) throw std::invalid_argument("interval");
    }
    int duration() const { return end-start; }
    bool overlaps(const Interval& other) const {
        return start<other.end && other.start<end;
    }
};
int main() {
    Interval a(540,600), b(600,660), c(599,610);
    std::cout << a.duration() << " " << a.overlaps(b) << " "
              << a.overlaps(c) << "\n";
    assert(!a.overlaps(b) && c.overlaps(a) && a.overlaps(a));
    try { Interval invalid(600,600); assert(false); }
    catch (const std::invalid_argument& e) { std::cout << e.what() << "\n"; }
}
```

```text
60 0 1
interval
```

## Reading the result

The constructor takes normalized minute offsets. A separate input parser should validate hour and minute fields before conversion. The overlap expression excludes both possibilities for disjoint intervals. Pairwise comparison costs constant time. Checking a new interval against n existing bookings still costs linear time without an index. A clearer representation alone does not improve that search bound.

## Interview questions

### Why retain two integer parameters instead of creating more types?

The two endpoints represent one relationship and have explicit names internally. Stronger types or named factories are useful if unit confusion remains common.

### How can you distinguish duplicate logic from coincidental similarity?

Examine changes. If two validations always change for one business requirement, they likely represent shared knowledge. Independent rules can look identical today.

### What if legacy code accepts zero duration?

Changing that behavior is a policy change. Capture existing behavior in tests, separate the structural refactor and obtain a deliberate decision about empty intervals.

## Revision

Use a smell to form a hypothesis. Locate actual maintenance pain, identify the missing concept and verify the intended boundaries.
