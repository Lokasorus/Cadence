{"id": "inheritance-types", "p": "book", "g": "OOP", "title": "Inheritance types", "level": "Intermediate", "tags": ["Choosing an inheritance shape", "OOP"], "prerequisites": "Base classes and public operations", "related": ["diamond", "interfaces"], "sources": {"Inheritance in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/inheritance-in-c/", "Object Composition-Delegation in C++ with Examples - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/object-composition-delegation-in-c-with-examples/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Choosing an inheritance shape

A document importer reads bytes, and only some implementations also support seeking. A single base can define reading. A derived type can add rewinding. A further specialization produces a multilevel chain. Several implementations of one reader form a hierarchical family. One object satisfying independent reading and seeking interfaces uses multiple inheritance. Combinations are often called hybrid inheritance.

Inheritance shape describes the class graph. Access mode describes what callers can use. Public derivation exposes a conversion to the accessible unambiguous base. Protected or private derivation restricts that conversion. A derived class still cannot directly access private base state merely because it inherits from it.

A common mistake is to put rewind on every reader and let live streams throw. Code receiving the broad interface would have to inspect every implementation. Separate capabilities let the compiler reject a request that the supplied type cannot support.

```dot
"Readable" -> {"Stream" "File"}
"Seekable" -> "File"
"File" -> "Audited file"
```

## Worked example

A two-character file begins at position zero. A consumer that accepts only Readable consumes A and then B. A separate operation using Seekable resets the cursor. The next read sees A. A stream can be passed to the first operation without inventing a meaningless reset.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <cassert>
#include <iostream>
#include <string>
struct Readable {
    virtual int next() = 0;
    virtual ~Readable() = default;
};
struct Seekable {
    virtual void rewind() = 0;
    virtual ~Seekable() = default;
};
class File : public Readable, public Seekable {
    std::string bytes = "AB";
    std::size_t pos = 0;
public:
    int next() override {
        if (pos == bytes.size()) return -1;
        return static_cast<unsigned char>(bytes[pos++]);
    }
    void rewind() override { pos = 0; }
};
int take(Readable& source) { return source.next(); }
void reset(Seekable& source) { source.rewind(); }
int main() {
    File f;
    int a = take(f), b = take(f);
    assert(take(f) == -1);
    reset(f);
    std::cout << char(a) << char(b) << char(take(f)) << "\n";
}
```

```text
ABA
```

## Reading the result

Two base views refer to one file with one cursor. Returning an int reserves minus one for exhaustion while leaving unsigned byte values available. Reads and rewind take constant time in this in-memory example. The buffer costs linear space. A compressed stream could require expensive reconstruction to seek, so callers should know the performance promise too.

## A second case · Inheritance and substitution

Public inheritance promises that a derived object can fill the role advertised by its base type. A client relying on the original contract should still work. A subtype may accept additional inputs or offer stronger results, but it must preserve previously valid calls and expected outcomes.

An account contract accepts deposits of at least one unit. A payroll client deposits three. An implementation enforcing a minimum of five rejects a legal call, even though both classes provide the same signature. Testing only deposits of ten hides the defect.

If minimums legitimately vary, make eligibility explicit in the contract or represent the rule with a separate policy supplied to the account.

## Interview questions

### Can a class inherit from several interfaces safely?

Yes, when each capability has a meaningful contract and shared state and conflicting member names are resolved deliberately.

### What is the default inheritance mode?

A class defaults to private inheritance. A struct defaults to public inheritance.

### Would a logging reader need another inheritance level?

A wrapper holding a Readable reference could add logging to any implementation. It avoids a parallel hierarchy for every possible source.

## Revision

Sketch the type graph, identify public conversions and test whether each derived object honors every operation exposed through its base.
