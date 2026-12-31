{"id": "copy-construction", "p": "book", "g": "OOP", "title": "Copy constructors", "level": "Intermediate", "tags": ["Making a copy independent", "OOP"], "prerequisites": "Object lifetime, pointers and value types", "related": ["lifetime", "object-memory"], "sources": {"Copy Constructor in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/copy-constructor-in-cpp/", "Move Constructors in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/move-constructors-in-c-with-examples/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Making a copy independent

A notebook keeps an undo snapshot. A shallow copy of an owning pointer would make both versions refer to the same allocation. Editing the current version would rewrite history, and two raw owners might release the same storage. Decide first whether the type promises independent values, shared immutable data or exclusive ownership.

A copy constructor initializes a new object from an existing one. Copy assignment replaces the state of an already live object. Compiler-generated copying works member by member. A vector already implements independent element copying, while a unique pointer deliberately prohibits copying. For a value-like wrapper around a unique pointer the wrapper must define its own copy policy.

Prefer the rule of zero when an ordinary value member expresses the semantics. Here a deliberately indirect integer makes independence visible without a large buffer.

```dot
"Original" -> "Allocation A · 8"
"Copy constructor" -> "Allocation B · 8"
"Allocation B · 8" -> "Edit B · 13"
"Original" -> "Read A · still 8"
```

## Worked example

Create an original holding 8. Copy construction allocates a second integer initialized to 8. The copy changes to 13. Assigning that copy to a third object replaces the third value. A later edit to the third must leave the second at 13. Self-assignment must preserve the value too.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <memory>
#include <iostream>
#include <cassert>
class Snapshot {
    std::unique_ptr<int> value;
public:
    explicit Snapshot(int n) : value(std::make_unique<int>(n)) {}
    Snapshot(const Snapshot& other) : Snapshot(other.get()) {}
    Snapshot& operator=(const Snapshot& other) {
        if (this != &other) {
            Snapshot temp(other);
            value.swap(temp.value);
        }
        return *this;
    }
    void set(int n) { *value = n; }
    int get() const { return *value; }
};
int main() {
    Snapshot a(8), b = a, c(0);
    b.set(13);
    c = b;
    c.set(21);
    c = c;
    std::cout << a.get() << " " << b.get() << " " << c.get() << "\n";
    assert(a.get()==8 && b.get()==13 && c.get()==21);
}
```

```text
8 13 21
```

## Reading the result

The delegating constructor funnels allocation through one path. Assignment constructs a complete replacement before swapping. If allocation fails the original target survives intact. The temporary releases the previous allocation. This class deliberately supplies copying without separate move operations. Copying a single integer is constant work apart from allocation. A deep copy of n elements takes linear time and additional storage.

## A second case · Copy, move and value semantics

Value semantics let a client copy an object and then modify one copy independently. A resource owner must decide whether copying duplicates the resource, shares it intentionally or is forbidden. Moving allows a destination to acquire resources from an object whose old value is no longer needed.

A 128 KiB image buffer and its independent deep copy occupy 256 KiB of payload. Transferring the original allocation to a new owner can keep that total at 128 KiB. The source object still exists and will be destroyed.

A move request can still invoke copying. Do not assume a moved-from standard library object is empty unless its contract guarantees that state.

## Interview questions

### Why accept the copy source by const reference?

It avoids another copy to form the parameter and permits copying from const objects.

### Does a shared pointer implement undo snapshots automatically?

It shares ownership of a pointee. Independent edits still require immutable contents, explicit cloning or a correct copy-on-write policy.

### How would a move operation affect this class?

Moving the unique pointer could leave the source empty. Define valid operations on an empty source or change the representation before adding defaulted moves.

## Revision

Write down ownership and aliasing rules. Test independence after construction, assignment, self-assignment and failure.
