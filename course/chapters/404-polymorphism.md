{"id": "polymorphism", "p": "book", "g": "OOP", "title": "Polymorphism", "level": "Intermediate", "tags": ["Separating overload selection from dispatch", "OOP"], "prerequisites": "Function signatures and base references", "related": ["virtual-functions", "operators"], "sources": {"Function Overriding in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/function-overriding-in-cpp/", "Templates in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/templates-cpp/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Separating overload selection from dispatch

A report generator uses one operation to label several record types. C++ can select an overloaded function by the static types of arguments, instantiate a template for a particular type or dispatch a virtual operation according to a live object's dynamic type. All allow one spelling to express different behavior, but the decisions occur at different times.

At a call site the compiler finds candidates and resolves overloads. If the chosen member is virtual and the call does not explicitly suppress dispatch, execution selects the final overrider for the object. An ordinary free function overload does not get a second chance to inspect the dynamic type.

This distinction matters when code moves from a concrete collection to a base-reference API. A refactor may silently change which helper overload runs, even though the same derived object survives.

```dot
"Expression through Record reference" -> "Static lookup and overload resolution"
"Static lookup and overload resolution" -> "Free helper · Record overload"
"Static lookup and overload resolution" -> "Virtual operation" -> "Invoice override"
```

## Worked example

Bind a Record reference to an Invoice. Passing the concrete invoice to a free helper chooses the Invoice overload. Passing the reference chooses the Record overload. Calling label on that same reference reaches Invoice. A template parameter deduced from the reference also sees Record, yet a virtual call inside the template retains dynamic dispatch.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <string>
#include <cassert>
struct Record {
    virtual std::string label() const { return "record"; }
    virtual ~Record() = default;
};
struct Invoice : Record {
    std::string label() const override { return "invoice"; }
};
std::string kind(const Record&) { return "base helper"; }
std::string kind(const Invoice&) { return "invoice helper"; }
template<class T>
void show(const T& x) {
    std::cout << kind(x) << " / " << x.label() << "\n";
}
int main() {
    Invoice bill;
    const Record& view = bill;
    show(bill);
    show(view);
    assert(kind(view) == "base helper");
    assert(view.label() == "invoice");
}
```

```text
invoice helper / invoice
base helper / invoice
```

## Reading the result

The two template instantiations resolve different helpers. Both virtual calls see the same underlying invoice. Dispatch here involves bounded work. Constructing and copying an arbitrary label would scale with its length. Templates can enable inlining at the cost of more compiled specializations. A virtual interface can accept implementations chosen at runtime.

## A second case · Overloading, overriding and binding

An overload set offers the same operation name with different parameter lists. The compiler chooses a compatible signature using available static types and conversion rules. For a virtual member, runtime dispatch then selects the implementation of that chosen signature using the receiving object’s dynamic type.

A base reference points to a student pricing object. Calling its virtual price function with 75 returns 60 after a 20% discount. A nonvirtual base call would return 75. Adding a different parameter type creates another candidate signature.

Use the C++ override specifier when implementing an inherited virtual method. It catches mistakes such as a missing const qualifier that would otherwise change the signature.

## Interview questions

### Can return type alone distinguish overloads?

Ordinary functions with identical parameter lists cannot be overloaded solely by changing their return type.

### What changes if the helper receives Record by value?

A separate base object is created and derived state is sliced away. Its virtual operation then sees a Record.

### Should you replace all virtual functions with templates for speed?

Measure representative workloads. Compilers can sometimes devirtualize calls, while template expansion can increase code size. Runtime extensibility may matter more than the dispatch cost.

## Revision

First resolve the call using static types. Then ask whether the selected operation dispatches virtually on a surviving derived object.
