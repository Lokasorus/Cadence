{"id": "lld-state", "p": "lld", "g": "Object model", "title": "Encapsulation", "level": "Intermediate", "tags": ["Keep a reservation and its remaining capacity consistent", "Object model"], "prerequisites": "Invariants and ownership of data", "related": ["lld-access", "lld-abstraction"], "sources": {"Coder Army · LLD lecture 2": "https://www.youtube.com/watch?v=QbGoqAgP_zg", "LLD lecture 2 · repository notes": "https://github.com/adityatandon15/Low-Level-Design-Course/blob/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2002/Notes.pdf", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Keep a reservation and its remaining capacity consistent

A room-booking service stores a map of holds and an integer called available. A cancellation handler erases a hold but forgets to increment available. There are now two stored answers to the same question. Encapsulation starts by choosing a source of truth and ensuring that all changes go through operations with clear preconditions.

For a small group meeting, hold quantities are positive integers and total reserved seats cannot exceed capacity. Compute availability from the holds. A request to resize an existing hold replaces that hold. Its old seats are part of the budget available for the replacement. Repeating the same request must leave the same result.

The trade-off is a scan on every availability check. For a venue with millions of holds a cached used count might be worth maintaining. That choice introduces a second invariant and a recovery requirement. Establish the simpler design and its tests first.

```dot
"Reservation request" -> "Find previous quantity"
"Find previous quantity" -> "Compute free plus previous"
"Compute free plus previous" -> {"Reject without mutation" "Replace one hold"}
"Replace one hold" -> "Recompute remaining capacity"
```

## Worked example

Five seats are available. A reserves three and B reserves two. Although free capacity is now zero, A may shrink to one. Two seats become available. B may grow from two to four, but a request for five would exceed total capacity. Removing A twice should free only one seat.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <cassert>
#include <iostream>
#include <map>
class Room {
    std::map<int,int> holds;
public:
    int freeSeats() const {
        int free = 5;
        for (const auto& row : holds) free -= row.second;
        return free;
    }
    bool reserve(int id, int count) {
        auto it = holds.find(id);
        int old = it == holds.end() ? 0 : it->second;
        if (count <= 0 || count > freeSeats() + old) return false;
        holds[id] = count;
        return true;
    }
    bool cancel(int id) { return holds.erase(id) == 1; }
};
int main() {
    Room r;
    auto check = [&](int id, int n, bool expected) {
        bool ok = r.reserve(id,n);
        assert(ok == expected);
        std::cout << ok << " " << r.freeSeats() << "\n";
    };
    check(1,3,true); check(2,2,true); check(1,1,true);
    check(2,4,true); check(2,4,true); check(2,5,false);
    bool a = r.cancel(1), again = r.cancel(1);
    assert(a && !again && r.freeSeats()==1);
}
```

```text
1 2
1 0
1 2
1 0
1 0
0 0
```

## Reading the result

A lookup by find avoids creating a phantom zero-sized hold during validation. Assignment occurs only on acceptance. With h holds, a generalized reservation takes O(h) time and the map uses O(h) space. Cancellation takes O(log h). The test uses a single writer. Two unsynchronized callers could both observe the same free seats, so lock the complete operation or serialize it at the storage layer.

## Interview questions

### Why is a public remaining-seat setter dangerous?

It would permit a value inconsistent with the actual holds. The caller should express the desired reservation instead.

### Is reserve idempotent here?

For a fixed ID and quantity, repeated successful replacement has the same state effect without intervening edits. A late retry after a different edit needs versioning.

### How could you check an optimized version?

Run the same sequence against this simple implementation and one using a cached count. Compare acceptance and remaining capacity after every operation, including failures and duplicate cancellations.

## Revision

Name the invariant, identify redundant state and test transitions that replace an existing record as well as those creating a new one.
