{"id": "interfaces", "p": "book", "g": "OOP", "title": "Abstraction and interfaces", "level": "Intermediate", "tags": ["Defining the promise of a lookup", "OOP"], "prerequisites": "Public methods, strings and references", "related": ["pillars", "abstract-classes"], "sources": {"Abstraction in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/abstraction-in-cpp/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Defining the promise of a lookup

A timetable screen wants to look up a room by class ID. Whether the answer comes from an in-memory table, a database or a cache should not change the meaning of the result. An abstraction keeps the client focused on that meaning. An interface states which operations are available.

A signature alone leaves important questions unanswered. Is an empty room name equivalent to an unknown class? Does a failed lookup change the output parameter? Is the comparison case-sensitive? Can a storage failure masquerade as a missing record? These distinctions affect the behavior of every client.

Here we require exact keys, allow empty assigned values and leave the output unchanged on a miss. The boolean describes presence. A production implementation should report storage failure separately. An owning result such as an optional string can also express absence without an output parameter.

```dot
"Timetable" -> "Rooms.find" [label="depends on"]
"Rooms.find" -> {"Present · write result" "Missing · preserve output"}
"Memory table" -> "Rooms.find" [label="implements"]
```

## Worked example

The table contains class A in room 12 and class B with an empty value. Looking up A succeeds. Looking up C next must leave 12 intact, while looking up B must succeed and replace 12 with an empty string. These three calls prevent several superficially correct implementations from passing.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <cassert>
#include <iostream>
#include <map>
#include <string>
struct Rooms {
    virtual bool find(const std::string& id, std::string& room) const = 0;
    virtual ~Rooms() = default;
};
class Table : public Rooms {
    std::map<std::string,std::string> data{{"A","12"},{"B",""}};
public:
    bool find(const std::string& id, std::string& room) const override {
        auto it = data.find(id);
        if (it == data.end()) return false;
        room = it->second;
        return true;
    }
};
void contract(const Rooms& rooms) {
    std::string out;
    bool a = rooms.find("A",out);
    assert(a && out == "12");
    bool c = rooms.find("C",out);
    assert(!c && out == "12");
    bool b = rooms.find("B",out);
    assert(b && out.empty());
    std::cout << a << " " << c << " " << b << "\n";
}
int main() { Table t; contract(t); }
```

```text
1 0 1
```

## Reading the result

The client tests only public behavior. A replacement implementation can run the same contract using the same initial data. A balanced tree needs O(log n) comparisons and copying a value costs O(value length). Map subscripting would insert missing keys and violate read-only semantics. A hash table can trade extra capacity for expected constant lookup counts.

## A second case · Abstraction and interfaces

An interface gives the caller a vocabulary for asking for a result. Its contract must also define meanings such as missing data, ordering and failure. An adapter translates a concrete implementation into that contract. Supplying the dependency when building the caller lets tests substitute a controlled implementation.

Eight clients each knowing three storage engines would create 24 direct relationships. One shared contract gives eight client dependencies and three implementations. A contract test can write, read, replace and delete the same key against each engine.

Two implementations can compile against the same interface yet disagree on whether a missing key throws. Specify and test the behavior explicitly.

## Interview questions

### Why make the operation const?

Reading should be possible through a const interface. The qualifier restricts modification through this object but cannot guarantee absence of external side effects.

### Can a database return false on timeout?

That would claim absence without evidence. Use an explicit error result or a documented exception.

### Should every class have an interface?

Introduce one when clients need stable behavior across a real boundary or varying implementations. A speculative wrapper can obscure a simple value type.

## Revision

State observable behavior on success, absence and failure. Check it through the smallest public contract a client actually needs.
