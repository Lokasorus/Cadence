{"id": "friends-statics", "p": "book", "g": "OOP", "title": "Friends and statics", "level": "Intermediate", "tags": ["Separating access rights from shared state", "OOP"], "prerequisites": "Class access and object lifetime", "related": ["pillars", "lifetime"], "sources": {"Friend Class and Function in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/friend-class-function-cpp/", "Const keyword in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/const-keyword-in-cpp/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Separating access rights from shared state

A warehouse assigns each crate a serial number. The serial belongs to a particular crate while the next available number belongs to the issuing process. An ordinary member exists once per object. A static data member is shared by the class. A static member function has no implicit object, so it needs an explicit instance to read an individual serial.

An audit report also needs a comparison of two serial numbers. Friendship gives a named nonmember or class permission to access private details. It does not add a hidden receiver, transfer ownership or turn a free function into a method. Friendship is neither automatically reciprocal nor transitive.

These are independent choices. A static method can work entirely with public data. A friend can inspect instance data without a shared counter. Narrow privileges reduce coupling to representation.

```dot
"Shared next number" -> {"Crate A · 100" "Crate B · 101"}
{"Crate A · 100" "Crate B · 101"} -> "Friend compares order"
"Shared next number" -> "Static issued count"
```

## Worked example

Begin the sequence at 100. Creating A stores 100 and advances the shared counter to 101. Creating B stores 101 and advances it again. The issued count is two even after one crate leaves scope. Copying would create duplicate serials, so the example deliberately disables it.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <cassert>
class Crate {
    static unsigned next;
    const unsigned serial;
public:
    Crate() : serial(next++) {}
    Crate(const Crate&) = delete;
    Crate& operator=(const Crate&) = delete;
    static unsigned issued() { return next - 100; }
    friend bool earlier(const Crate& a, const Crate& b) {
        return a.serial < b.serial;
    }
};
unsigned Crate::next = 100;
int main() {
    Crate a;
    {
        Crate b;
        assert(earlier(a,b) && !earlier(b,a));
        std::cout << earlier(a,b) << "\n";
    }
    std::cout << Crate::issued() << "\n";
    assert(Crate::issued() == 2);
}
```

```text
1
2
```

## Reading the result

The single out-of-class definition provides storage for the counter. A C++17 inline static member is another option. The example uses constant work per construction and one number per object. The counter tracks historical issuance rather than live objects. It assumes one thread, a short run and no overflow. A process restart or a second issuing process could reuse numbers.

## A second case · Static, final, const and immutability

A static field belongs to the class and is shared by its instances. Immutability asks a separate question about whether observable state can change after construction. A fixed reference may still point to a mutable collection, and a read-only view can reflect changes made through another alias.

Sixteen parsers each storing a separate 64 KiB lookup table use 1024 KiB. Sharing one immutable table uses 64 KiB. If one parser receives permission to edit that table, all other parsers can suddenly interpret the same input differently.

Defensively copy caller-owned mutable data before retaining it. If its elements are also mutable, copying only the outer container leaves a path for changes.

## Interview questions

### Why can earlier access private members without a getter?

The class explicitly grants that function access. Callers receive the ordering answer without gaining a serial accessor.

### Can a static member function be virtual?

No. Virtual dispatch depends on a particular object, which a static call lacks.

### Would an atomic counter guarantee globally unique serials?

It can coordinate threads sharing that counter until exhaustion. Independent processes and restarts require a larger identity scheme or persistent allocator.

## Revision

Treat per-instance identity, class-wide storage and permission to inspect representation as separate decisions.
