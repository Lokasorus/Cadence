{"id": "lld-abstraction", "p": "lld", "g": "Object model", "title": "Abstraction", "level": "Intermediate", "tags": ["Make a checkout independent of the clock source", "Object model"], "prerequisites": "Pure virtual functions and error handling", "related": ["interfaces", "lld-contracts"], "sources": {"Coder Army · LLD lecture 2": "https://www.youtube.com/watch?v=QbGoqAgP_zg", "LLD lecture 2 · repository notes": "https://github.com/adityatandon15/Low-Level-Design-Course/blob/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2002/Notes.pdf", "Abstraction in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/abstraction-in-cpp/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Make a checkout independent of the clock source

A checkout hold expires after a deadline. The first version reads the operating system clock inside the checkout method. Tests sleep until the deadline and occasionally fail when the machine is busy. A better abstraction captures the capability the checkout actually needs, namely reading the current instant on the same timeline as the deadline.

An interface containing sleep, calendar formatting, timezone conversion and clock adjustment would force every test double to implement unrelated behavior. A narrow clock has one operation. Its semantic contract includes units, origin and whether time can move backward. A duration measured within a process generally needs a monotonic clock. A persisted expiry shared by different machines requires a different agreement.

Represent the expiration instant using the clock's own time-point type. Compare once per decision. The policy below defines the hold as valid strictly before the deadline and expired at equality.

```dot
"Checkout" -> "Clock · now" [label="borrows"]
"Monotonic adapter" -> "Clock · now" [arrowhead=empty]
"Manual clock" -> "Clock · now" [arrowhead=empty]
"Checkout" -> "Deadline comparison"
```

## Worked example

The manual clock starts at its zero point. The hold lasts five seconds. At second four it is valid. At second five it expires without sleeping or reading wall time. The same policy can use a steady-clock adapter in the running process.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <cassert>
#include <iostream>
#include <chrono>
#include <stdexcept>
using Seconds = std::chrono::seconds;
using Instant = std::chrono::steady_clock::time_point;
struct Clock {
    virtual Instant now() const = 0;
    virtual ~Clock() = default;
};
struct Live : Clock {
    Instant now() const override { return std::chrono::steady_clock::now(); }
};
class Manual : public Clock {
    Instant current{};
public:
    Instant now() const override { return current; }
    void advance(Seconds s) {
        if (s.count() < 0) throw std::invalid_argument("backwards");
        current += s;
    }
};
bool valid(const Clock& clock, Instant deadline) {
    return clock.now() < deadline;
}
int main() {
    Manual clock;
    auto end = clock.now() + Seconds(5);
    clock.advance(Seconds(4));
    bool before = valid(clock,end);
    clock.advance(Seconds(1));
    bool boundary = valid(clock,end);
    std::cout << before << " " << boundary << "\n";
    assert(before && !boundary);
}
```

```text
1 0
```

## Reading the result

The function borrows a clock for a single call. The manual adapter can be adjusted by its test owner while the policy sees only a const clock. Each check uses constant state and one read. For a pure calculation accepting an explicit instant would be even simpler. A clock interface becomes useful when a component must choose the moment to sample during a longer workflow.

## Interview questions

### Why use a monotonic clock?

Elapsed time within a process should remain meaningful when the system wall clock is corrected.

### Can the steady-clock deadline be stored for another machine?

Its origin is not a portable shared epoch. Use an agreed timestamp and an authoritative expiration policy for a distributed hold.

### How do you avoid two successful buyers at expiry?

Perform the expiry check and state transition at one authoritative serialization point. Injecting a clock improves testability but does not provide atomicity.

## Revision

Specify the time contract before choosing an adapter. Test just before, exactly at and just after the boundary without real waiting.
