{"id": "lld-access", "p": "lld", "g": "Object model", "title": "Access modifiers", "level": "Beginner", "tags": ["Decide who can finalize a draft", "Object model"], "prerequisites": "Class members and inheritance", "related": ["lld-objects", "lld-state"], "sources": {"Coder Army · LLD lecture 2": "https://www.youtube.com/watch?v=QbGoqAgP_zg", "LLD lecture 2 · repository notes": "https://github.com/adityatandon15/Low-Level-Design-Course/blob/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2002/Notes.pdf", "C++ Classes and Objects - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/c-classes-and-objects/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Decide who can finalize a draft

An invoice draft starts with public fields for its total and sent flag. A caller can mark an empty invoice sent, change the total after dispatch or flip the flag backward. Making every field private and adding unrestricted setters merely gives these mistakes longer names. Start from the operations allowed in each state.

A public method is part of the caller's contract. Private members hide representation from ordinary clients and derived code. Protected members can support derived implementations, but exposing mutable protected state gives every subclass a chance to violate the same invariants. Prefer a small protected hook to protected storage if an extension point is genuinely needed.

Here there is no extension requirement. Make the invoice final, allow a bounded positive addition while open and permit finalization once a nonzero total exists. Query methods return values. No client obtains a writable reference to the balance.

```dot
"Caller" -> {"add amount" "finalize" "read total"}
{"add amount" "finalize"} -> "Private open-state check"
"Private open-state check" -> "Private total and sealed flag"
"read total" -> "Copy of amount"
```

## Worked example

A new draft rejects immediate finalization. Adding 750 succeeds. A second addition of 300 exceeds the exercise's 1,000-unit ceiling. Finalization succeeds with the original 750. A retry returns false and an attempt to add 1 afterward must also fail.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <cassert>
class Draft final {
    int amount = 0;
    bool sealed = false;
    bool open() const { return !sealed; }
public:
    bool add(int units) {
        if (!open() || units <= 0 || units > 1000 - amount) return false;
        amount += units;
        return true;
    }
    bool finalize() {
        if (!open() || amount == 0) return false;
        sealed = true;
        return true;
    }
    int total() const { return amount; }
};
int main() {
    Draft d;
    bool empty = d.finalize();
    bool ok = d.add(750), excess = d.add(300);
    bool done = d.finalize(), repeat = d.finalize();
    bool late = d.add(1);
    std::cout << empty << ok << excess << done << repeat << late << "\n";
    std::cout << d.total() << "\n";
    assert(!empty && ok && !excess && done && !repeat && !late);
    assert(d.total() == 750);
}
```

```text
010100
750
```

## Reading the result

The boolean results distinguish successful transitions from rejections. All operations are constant time and storage is fixed. A typed outcome can distinguish over-limit from already sealed. The flag means the object is locally finalized. Sending an invoice is a separate operation that can fail or need a retry. A shared draft requires one synchronized or transactional check-and-update boundary.

## Interview questions

### Why not return an int reference for convenience?

A caller could retain it and write an invalid amount after finalization without invoking any guard.

### Would private access stop an unauthorized customer?

C++ access control guides program structure at compile time. Authorization must happen at the application boundary using the actor and resource.

### What if a subclass needs custom limits?

Inject a validated limit or a policy that supplies the limit. Keep the actual transition and amount checks under the same class's control.

## Revision

Design public commands first, expose read-only observations and keep mutable representation behind one set of enforceable rules.
