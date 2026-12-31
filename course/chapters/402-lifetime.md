{"id": "lifetime", "p": "book", "g": "OOP", "title": "Constructors and destructors", "level": "Beginner", "tags": ["Making cleanup follow object lifetime", "OOP"], "prerequisites": "Scope and class members", "related": ["exceptions", "object-memory"], "sources": {"Constructors in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/constructors-c/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Making cleanup follow object lifetime

A report exporter reserves a slot and opens a destination before it begins writing. If opening the destination fails, who returns the slot? A constructor establishes a usable object. A destructor releases the responsibility acquired during construction. Binding ownership to lifetime is called Resource Acquisition Is Initialization, or RAII.

C++ initializes base classes and members before entering the constructor body. Ordinary members follow declaration order, even if the initializer list is written differently. Destruction unwinds successfully constructed components in reverse. If construction of the enclosing object throws, its own destructor cannot run because initialization never completed.

An owner should also define what copying means. Copying a unique reservation by duplicating its handle would create two objects that both believe they must release it. Disable copying or use a standard owner with the desired behavior.

```dot
"Construct slot" -> "Construct destination"
"Construct destination" -> "Enter exporter body" [label="success"]
"Construct destination" -> "Destroy slot only" [label="throws"]
"Enter exporter body" -> "Destroy exporter then members"
```

## Worked example

Trace a failing exporter. The slot increments the live reservation count to one. Construction of the destination throws before the exporter body. The slot's destructor runs and returns the count to zero before the catch block observes it. A successful exporter instead owns the reservation until its scope ends.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <stdexcept>
#include <cassert>
struct Slot {
    int& live;
    explicit Slot(int& count) : live(count) { ++live; }
    Slot(const Slot&) = delete;
    Slot& operator=(const Slot&) = delete;
    ~Slot() { --live; }
};
struct Destination {
    explicit Destination(bool ready) {
        if (!ready) throw std::runtime_error("offline");
    }
};
struct Exporter {
    Slot slot;
    Destination destination;
    Exporter(int& n, bool ready) : slot(n), destination(ready) {}
};
int main() {
    int n = 0;
    try { Exporter bad(n, false); }
    catch (const std::runtime_error& e) {
        std::cout << e.what() << " " << n << "\n";
    }
    assert(n == 0);
    { Exporter good(n, true); std::cout << n << "\n"; }
    std::cout << n << "\n";
    assert(n == 0);
}
```

```text
offline 0
1
0
```

## Reading the result

The counter is borrowed and outlives both exporters. Each acquisition and release costs constant time. For n acquired resources unwinding can require n releases. Keep cleanup nonthrowing, especially while another exception is already propagating. If closing a file can report a meaningful error, provide an explicit checked completion operation and retain a safe destructor for fallback cleanup.

## A second case · Constructors, lifetime and RAII

Resource acquisition is initialization ties each acquired resource to an object whose destructor releases it. Scope exit runs destructors on normal return and during exception unwinding. When construction fails, fully constructed members and base subobjects are cleaned up even though the enclosing object never completed construction.

A loader opens four files using four owning handles. Opening the fifth throws. The four existing handles close automatically in reverse construction order. A version holding four raw handles with cleanup only at the final return would skip that cleanup.

Acquire ownership immediately. A delay between opening a resource and placing it inside a guard leaves an exception path that can leak it.

## Interview questions

### Why use an initializer list for a reference?

A reference must be bound during initialization. Assignment in the constructor body would be too late.

### Does a failing Destination run its destructor?

Its own destructor does not run. Its already constructed bases and members would still be unwound.

### When can RAII fail to release a resource?

Abrupt process termination can skip ordinary stack unwinding. Durable external reservations may need leases or recovery independent of local destructors.

## Revision

Establish ownership during initialization. Track exactly which components finished construction and release those in reverse order.
