{"id": "lld-dependency", "p": "lld", "g": "Object model", "title": "Dependency", "level": "Intermediate", "tags": ["Borrow a formatter only while printing", "Object model"], "prerequisites": "Method arguments, ownership and abstraction", "related": ["lld-abstraction", "lld-relationships"], "sources": {"Coder Army · LLD lecture 4": "https://www.youtube.com/watch?v=nPJyyO9pb5s", "LLD lecture 4 · repository notes": "https://github.com/adityatandon15/Low-Level-Design-Course/blob/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2004/notes.pdf", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Borrow a formatter only while printing

A transcript can be displayed in a short mobile view or a detailed review. An initial class builds a specific formatter in its constructor and stores it permanently. A student who switches display modes now needs another transcript or a mutable global preference. The lifetime of the formatting decision was made much longer than necessary.

A dependency exists when a change to one element can affect another that uses it. A method parameter is a useful way to express a temporary collaboration. UML often draws a dashed arrow from the client to the supplier. A persistent association can also create a dependency. The distinction here is whether an object retains a link after the call.

Keep marks in the transcript and accept the formatting behavior for a single render operation. The formatter sees one mark and receives no access to change the collection. The caller can supply a different implementation for the next screen.

```dot
"Transcript" -> "Marks" [dir=both,arrowtail=diamond,arrowhead=none]
"Transcript" -> "Formatter" [style=dashed,label="render argument"]
{"Compact" "Detailed"} -> "Formatter" [arrowhead=empty]
```

## Worked example

Two marks, 72 and 86, appear as numbers on a compact screen. The detailed view appends the denominator to each. Both use the same transcript instance. The compact formatter can be a temporary because render does not store a reference to it after returning.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <vector>
#include <string>
#include <cassert>
#include <iostream>
struct Formatter {
    virtual std::string show(int mark) const = 0;
    virtual ~Formatter() = default;
};
struct Compact : Formatter {
    std::string show(int n) const override { return std::to_string(n); }
};
struct Detailed : Formatter {
    std::string show(int n) const override { return std::to_string(n)+"/100"; }
};
class Transcript {
    std::vector<int> marks{72,86};
public:
    std::string render(const Formatter& fmt) const {
        std::string result;
        for (int mark : marks) {
            if (!result.empty()) result += ", ";
            result += fmt.show(mark);
        }
        return result;
    }
};
int main() {
    Transcript t;
    auto a = t.render(Compact{}), b = t.render(Detailed{});
    std::cout << a << "\n" << b << "\n";
    assert(a=="72, 86" && b=="72/100, 86/100");
}
```

```text
72, 86
72/100, 86/100
```

## Reading the result

The returned string owns its data. The temporary formatter can die at the end of the expression without invalidating the output. The traversal visits n marks. With amortized string growth and bounded formatting cost per mark, work scales with output length. For large reports stream rows to a caller-owned destination and define what happens after partial output.

## Interview questions

### Why use a reference instead of a nullable pointer?

Formatting is required for the operation. A reference communicates that a valid formatter must be supplied.

### Would a callable parameter also work?

Yes. A function object or template fits a one-operation collaborator. A virtual interface fits runtime selection among a known family of implementations.

### What if rendering continues after the call returns?

A borrowed temporary can expire before a background task uses it. Capture an owned value or another lifetime-managed dependency and decide how cancellation releases it.

## Revision

Distinguish using a collaborator during a call from retaining a relationship. The lifetime of a borrowed reference must cover every use.
