{"id": "kiss", "p": "lld", "g": "Principles", "title": "KISS", "level": "Beginner", "tags": ["Pick the simplest representation that handles the boundary", "Principles"], "prerequisites": "Arrays, loops and boundary values", "related": ["complexity", "dry"], "sources": {"KISS Principle in Software Development - GeeksforGeeks": "https://www.geeksforgeeks.org/software-engineering/kiss-principle-in-software-development/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Pick the simplest representation that handles the boundary

A study group wants to suggest a free half-hour meeting slot between 09:00 and 12:00. Someone proposes an interval tree, a scheduler service and a ranking plugin. Those tools may solve larger problems, but the current contract has six discrete positions, one day and no ranking beyond earliest available.

KISS asks which design a maintainer can understand, test and change while preserving the actual requirements. Here an array of six booleans expresses the complete state. A slot index corresponds to a single half-hour interval. Marking a booking changes one entry and repeated marking is harmless.

The simplification depends on explicit assumptions. Bookings must align to the grid, a meeting occupies exactly one slot, and hour boundaries use a single local day. Reject a booking outside the window. Silently rounding an arbitrary time onto this grid could produce a false availability claim.

```dot
"Validate slot" -> "Mark occupied"
"Mark occupied" -> "Scan slots 0 to 5"
"Scan slots 0 to 5" -> {"First free index" "No slot available"}
```

## Worked example

Slots 0, 1 and 3 are booked. Index 2 is the first free one. Starting at 09:00, two half-hour offsets give 10:00. Reserving 2 makes 4 the next candidate. After all six are taken a separate no-slot result is needed because zero is a real appointment.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <array>
#include <cassert>
#include <iostream>
#include <stdexcept>
class Morning {
    std::array<bool,6> busy{};
public:
    void reserve(int slot) {
        if (slot<0 || slot>=6) throw std::out_of_range("slot");
        busy[slot]=true;
    }
    int first() const {
        for (int i=0;i<6;++i) if (!busy[i]) return i;
        return -1;
    }
};
int main() {
    Morning m;
    assert(m.first()==0);
    for (int i : {0,1,1,3}) m.reserve(i);
    std::cout << m.first() << " " << 540+30*m.first() << "\n";
    assert(m.first()==2);
    for (int i : {2,4,5}) m.reserve(i);
    std::cout << m.first() << "\n";
    assert(m.first()==-1);
    try { m.reserve(6); assert(false); }
    catch (const std::out_of_range&) { std::cout << "invalid\n"; }
}
```

```text
2 600
-1
invalid
```

## Reading the result

The output uses minutes after midnight. Index 2 corresponds to 600 minutes. For s slots the design stores O(s) flags, marks one in constant time and scans at most s. Six checks are easy to bound. If two clients reserve concurrently the service must perform a conditional reservation as one atomic operation. This local model records occupied slots without resolving simultaneous claims.

## Interview questions

### Is a shorter implementation automatically simpler?

A dense bit trick might use fewer characters but hide the meaning of invalid or full states. Review the operations and tests a future maintainer must understand.

### What if the meeting needs an hour?

Find a run of two free slots. Keep the same representation if all durations remain aligned and the window is small.

### When should the structure change?

A long sparse calendar with arbitrary intervals and frequent overlap queries may justify ordered intervals or a database index. Measure the new workload before selecting a more complex structure.

## Revision

Write down the actual bounds, choose a representation that expresses them directly and say which requirement would force a redesign.
