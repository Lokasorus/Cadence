{"id": "lld-dispatch", "p": "lld", "g": "Object model", "title": "Virtual functions", "level": "Intermediate", "tags": ["Choose an exporter without a type switch", "Object model"], "prerequisites": "Base pointers and runtime polymorphism", "related": ["virtual-functions", "lld-poly"], "sources": {"Coder Army · LLD lecture 3": "https://www.youtube.com/watch?v=KGOEK0-XBIg", "LLD lecture 3 · repository notes": "https://github.com/adityatandon15/Low-Level-Design-Course/blob/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2003/notes.pdf", "Virtual Function in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/virtual-function-cpp/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Choose an exporter without a type switch

A study app exports a summary to several destinations. A switch on an enum initially seems convenient. Later the preview, download and scheduled export paths each acquire their own switch. Adding a destination now requires finding and changing every caller. Expose one rendering operation so those callers can collaborate with an exporter without inspecting its type.

A virtual operation allows the object selected at runtime to provide the implementation. The public contract here converts an immutable summary into a string without modifying it or contacting external services. Keeping rendering separate from file writing makes a preview safe and repeatable.

The factory or composition root still has to create concrete exporters. The improvement is that construction decisions live in one place. A virtual call alone does not discover plugins, configure storage or choose an output format.

```dot
"Composition root" -> {"Plain exporter" "Table exporter"}
{"Plain exporter" "Table exporter"} -> "Exporter contract" [arrowhead=empty]
"Preview and download" -> "Exporter contract" [label="render"]
```

## Worked example

The same summary contains seven completed and three pending tasks. A text renderer builds a sentence. A compact renderer produces a header and numeric row. Both are invoked through the same interface. The summary remains unchanged and the owning collection destroys the concrete renderers when it leaves scope.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <cassert>
#include <iostream>
#include <memory>
#include <vector>
#include <string>
struct Summary { unsigned complete, pending; };
struct Exporter {
    virtual std::string render(const Summary&) const = 0;
    virtual ~Exporter() = default;
};
struct Plain : Exporter {
    std::string render(const Summary& s) const override {
        return std::to_string(s.complete)+" done, "+
               std::to_string(s.pending)+" pending";
    }
};
struct Table : Exporter {
    std::string render(const Summary& s) const override {
        return "done,pending\n"+std::to_string(s.complete)+","+
               std::to_string(s.pending);
    }
};
int main() {
    const Summary s{7,3};
    std::vector<std::unique_ptr<Exporter>> formats;
    formats.push_back(std::make_unique<Plain>());
    formats.push_back(std::make_unique<Table>());
    for (const auto& e : formats) std::cout << e->render(s) << "\n";
    assert(formats[0]->render(s)=="7 done, 3 pending");
    assert(formats[1]->render(s)=="done,pending\n7,3");
}
```

```text
7 done, 3 pending
done,pending
7,3
```

## Reading the result

Pointers preserve dynamic type and give each renderer one owner. A virtual destructor ensures correct cleanup. Total work scales with produced text and exporter count. The table example is deliberately restricted to numeric fields. Adding arbitrary text requires a real escaping and encoding policy. Stateless renderers can be reused with immutable input, while shared mutable output streams require coordination.

## Interview questions

### Why put const on both the argument and the method?

One protects the supplied summary through the reference. The other allows a const exporter to render and restricts changes to its ordinary members.

### Why avoid a virtual render call inside the base constructor?

Derived state has not been initialized and dispatch is restricted during construction. Invoke rendering after creating a complete concrete object.

### When would a simple switch be preferable?

A small closed set with one short decision point and no independently changing implementations may be clearer as a single exhaustive switch.

## Revision

Concentrate object selection at creation, keep the runtime operation narrow and preserve dynamic type through the ownership boundary.
