{"id": "lld-aggregation", "p": "lld", "g": "Object model", "title": "Aggregation", "level": "Intermediate", "tags": ["Model a reading list whose books outlive it", "Object model"], "prerequisites": "Associations and collection ownership", "related": ["lld-association", "lld-composition"], "sources": {"Coder Army · LLD lecture 4": "https://www.youtube.com/watch?v=nPJyyO9pb5s", "LLD lecture 4 · repository notes": "https://github.com/adityatandon15/Low-Level-Design-Course/blob/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2004/notes.pdf", "Object Composition-Delegation in C++ with Examples - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/object-composition-delegation-in-c-with-examples/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Model a reading list whose books outlive it

A learner creates two reading lists containing the same book. Deleting the interview list must not remove the book from the architecture list. Storing a separate authoritative book in each list duplicates metadata. Letting each list exclusively own the same object would make deletion unsafe.

Shared aggregation describes a whole associated with parts that can exist independently. In a UML sketch the open diamond appears at the whole. Its precise semantics depend on the model, so write the actual rules. Here the catalog owns books, several lists can reference the same book, and destroying a list removes its membership records only.

Use IDs for memberships and resolve them at display time. This design avoids holding pointers into a catalog that may reorganize its storage. It does introduce a missing-record case. A book removed from the catalog should have a defined display outcome rather than causing accidental recreation.

```dot
"Interview list" -> "Book 42" [dir=both,arrowtail=odiamond,arrowhead=none]
"Architecture list" -> "Book 42" [dir=both,arrowtail=odiamond,arrowhead=none]
"Catalog" -> "Book 42" [label="owns record"]
```

## Worked example

Both lists contain book 42. A duplicate insertion in the architecture list is ignored. The catalog corrects the title once and both lists resolve the new title. Destroying the interview list leaves the other usable. Finally the catalog removes the book. The remaining list shows that its reference is unavailable.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <map>
#include <set>
#include <string>
#include <iostream>
#include <cassert>
using Catalog = std::map<int,std::string>;
class ReadingList {
    std::set<int> ids;
public:
    bool add(int id, const Catalog& books) {
        return books.count(id) && ids.insert(id).second;
    }
    std::string title(int id, const Catalog& books) const {
        if (!ids.count(id)) return "not listed";
        auto pos = books.find(id);
        return pos == books.end() ? "unavailable" : pos->second;
    }
};
int main() {
    Catalog books{{42,"Systems"}};
    ReadingList architecture;
    bool ok = architecture.add(42,books), dup = architecture.add(42,books);
    assert(ok && !dup);
    {
        ReadingList interview;
        interview.add(42,books);
        books.at(42) = "Systems II";
        std::cout << interview.title(42,books) << "\n";
    }
    std::cout << architecture.title(42,books) << "\n";
    books.erase(42);
    assert(architecture.title(42,books)=="unavailable");
    std::cout << architecture.title(42,books) << "\n";
}
```

```text
Systems II
Systems II
unavailable
```

## Reading the result

A membership and title lookup each take logarithmic comparisons in their respective tree containers. The result copies the title. A typed result would distinguish an unavailable record from a real book whose title is unavailable. The catalog must not recycle IDs for unrelated books. For concurrent edits, resolve against a consistent snapshot or document that titles may change during display.

## Interview questions

### Does the open diamond require a shared pointer?

No. It describes a domain relationship. IDs, borrowed references or managed handles can implement the lifetime policy.

### Why use a set instead of a vector?

The example forbids duplicates and does not preserve custom reading order. A ranked membership record would better support drag-and-drop ordering.

### What if users want to preserve the title they saw at save time?

Store the captured title or a catalog version on the membership. That historical value has a different purpose from the current catalog title.

## Revision

Write down who owns the part, which wholes can reference it and how unavailable parts appear. Use the open diamond only when it clarifies that policy.
