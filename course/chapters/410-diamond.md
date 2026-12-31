{"id": "diamond", "p": "book", "g": "OOP", "title": "Diamond problem", "level": "Advanced", "tags": ["Counting base objects before resolving names", "OOP"], "prerequisites": "Multiple inheritance and constructor order", "related": ["inheritance-types", "virtual-functions"], "sources": {"Multiple Inheritance in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/multiple-inheritance-in-c/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Counting base objects before resolving names

A campus assistant is both a learner and an employee. Both roles refer to a person record. In ordinary multiple inheritance, each role contributes its own nonvirtual Person base subobject. A bare member access becomes ambiguous because the compiler has two routes to two fields.

Qualifying the path chooses one field. It does not combine the two records. If the domain requires one shared person, both intermediate classes can virtually inherit Person. The most-derived class then initializes that shared virtual base. This use of virtual controls subobject sharing. Virtual functions independently control method dispatch.

Before choosing a fix, ask whether the roles even need inheritance. An assistant holding two role objects that refer to a shared stable person ID can separate identity from assignment and allow a role to end independently.

```dot
"Person · one identity" -> {"Learner" "Employee"} [label="virtual base"]
{"Learner" "Employee"} -> "Assistant"
```

## Worked example

Consider two ordinary paths both initialized to ID 7. Updating only the learner path to 9 leaves the employee path at 7. With virtual inheritance, both views refer to the same Person initialized by Assistant. The two paths lead to equal Person pointers, and a write through either is visible through the other.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <cassert>
#include <iostream>
struct Person {
    int id;
    explicit Person(int n) : id(n) {}
};
struct Learner : virtual Person { Learner() : Person(1) {} };
struct Employee : virtual Person { Employee() : Person(2) {} };
struct Assistant : Learner, Employee {
    Assistant() : Person(7) {}
};
int main() {
    Assistant a;
    Person* first = static_cast<Learner*>(&a);
    Person* second = static_cast<Employee*>(&a);
    assert(first == second);
    std::cout << first->id << " " << second->id << "\n";
    first->id = 9;
    std::cout << a.id << " " << second->id << "\n";
    Learner solo;
    assert(solo.id == 1);
}
```

```text
7 7
9 9
```

## Reading the result

The 1 and 2 initializers matter when the roles are most-derived objects themselves. During Assistant construction, the shared base takes 7. The pointer comparison tests identity directly instead of relying on coincidentally equal field values. Field access has bounded cost for this hierarchy. Actual layout, alignment and extra bookkeeping depend on the implementation. Counting fields alone cannot predict sizeof.

## A second case · Multiple inheritance and the diamond

A diamond arises when two intermediate classes inherit the same ancestor and a final class inherits both intermediates. Ordinary C++ inheritance embeds a base subobject along each path. Virtual inheritance lets both paths refer to one common base, which the most-derived constructor initializes.

A teaching assistant inherits student and employee roles, each derived from Person. With a 24-byte Person portion, two independent paths store 48 bytes of person state. A shared virtual base stores 24, allowing both roles to observe the same identity.

Shared storage does not automatically resolve competing overrides. Decide which implementation the final class should expose and account separately for compiler-specific layout overhead.

## Interview questions

### What if only Learner virtually inherits Person?

The ordinary Employee path still contributes its own separate Person. Virtual sharing applies among virtual paths.

### Does sharing a base resolve every method conflict?

No. If both roles override the same virtual operation, the final class may need to supply a unique final overrider.

### When are two separate base records appropriate?

If the inherited state genuinely represents distinct role-specific records, sharing would conflate identities. Explicit named member objects often make that distinction easier to see.

## Revision

Count subobjects, then select ownership. Qualification chooses a path. Virtual inheritance shares a base and shifts construction to the most-derived type.
