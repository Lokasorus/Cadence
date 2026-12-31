{"id": "abstract-classes", "p": "book", "g": "OOP", "title": "Abstract classes", "level": "Intermediate", "tags": ["Sharing a workflow without sharing every decision", "OOP"], "prerequisites": "Virtual functions and invariants", "related": ["interfaces", "virtual-functions"], "sources": {"Abstraction in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/abstraction-in-cpp/", "Pure Virtual Destructor in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/pure-virtual-destructor-c/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Sharing a workflow without sharing every decision

Two report formats need the same validation and framing but different separators. If each subclass owns the entire export method, one may forget to reject a missing field. A base class can implement the fixed steps and declare just the variation as a pure virtual function. An abstract class is a class with at least one pure final overrider. It cannot be instantiated directly.

The public entry point below is nonvirtual. It validates a field pair and assembles the result using a private virtual separator rule. Derived classes can override a private virtual function even though ordinary clients cannot call it. This arrangement is often called the non-virtual interface idiom.

A base class can hold state and provide substantial working behavior. If the only variation is a single constant, passing a separator value is usually simpler. A hook is justified when selection needs actual policy or existing subclasses must honor the same sequence.

```dot
"Public row operation" -> "Validate both fields"
"Validate both fields" -> "Reject missing value" [label="invalid"]
"Validate both fields" -> "Private virtual separator" [label="valid"]
"Private virtual separator" -> "Assemble result"
```

## Worked example

For two names Ada and Lin, a pipe report should yield Ada|Lin while a spaced report yields Ada Lin. With either object an empty second name must be rejected before formatting. Input is restricted to simple names without delimiters. This is a display formatter, not a general CSV writer.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <cassert>
#include <iostream>
#include <stdexcept>
#include <string>
#include <type_traits>
class Report {
    virtual char separator() const = 0;
public:
    virtual ~Report() = default;
    std::string row(const std::string& a, const std::string& b) const {
        if (a.empty() || b.empty()) throw std::invalid_argument("missing");
        return a + separator() + b;
    }
};
struct Pipe : Report { char separator() const override { return '|'; } };
struct Space : Report { char separator() const override { return ' '; } };
void show(const Report& r) {
    std::cout << r.row("Ada","Lin") << "\n";
    try { r.row("Ada",""); assert(false); }
    catch (const std::invalid_argument& e) { std::cout << e.what() << "\n"; }
}
int main() {
    static_assert(std::is_abstract<Report>::value, "requires a format");
    show(Pipe{});
    show(Space{});
}
```

```text
Ada|Lin
missing
Ada Lin
missing
```

## Reading the result

The compile-time check protects the design intent. The temporary concrete objects survive the calls to show. Validation checks string lengths in constant time, while assembling the result requires linear time and output storage in the combined lengths. A more elaborate exporter could stream escaped fields to a sink to avoid large intermediate strings.

## Interview questions

### Can an abstract base have a constructor?

Yes. It initializes its base subobject when a concrete derived object is constructed.

### Can a pure virtual destructor be left undefined?

It needs a definition when derived destruction invokes it, even though marking it pure makes the class abstract.

### How can a derived class undermine the workflow?

It could hide the public method when called through the concrete type. Keep clients on the base interface and test the invariant across all supported implementations.

## Revision

Keep common ordering and validation in one operation. Let derived types implement only the behavior intended to vary.
