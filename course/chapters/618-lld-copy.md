{"id": "lld-copy", "p": "lld", "g": "Object model", "title": "Shallow and deep copy", "level": "Advanced", "tags": ["Copy a document without duplicating every asset", "Object model"], "prerequisites": "Copy constructors and shared ownership", "related": ["copy-construction", "lld-memory"], "sources": {"Copy Constructor in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/copy-constructor-in-cpp/", "Move Constructors in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/move-constructors-in-c-with-examples/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Copy a document without duplicating every asset

A slide editor offers Duplicate. A shallow record copy initially shares everything. Changing a caption in the duplicate rewrites the original. The next implementation clones every byte, including a large read-only background. It fixes isolation but makes copying hundreds of slides expensive. Define copy semantics per edge in the object graph.

Editable captions belong to one document and should be copied independently. An immutable background can be shared safely when every writer must create a new background to change it. The duplicate should observe the same original image bytes until one document chooses a replacement.

C++ value members can express both decisions without a custom copy constructor. A vector of strings copies its editable elements. A shared pointer to a genuinely const object copies the ownership handle. Merely converting one mutable pointer to a const view would still leave other writers able to change the object.

```dot
"Original" -> "Captions A" [label="owns"]
"Duplicate" -> "Captions B" [label="owns"]
{"Original" "Duplicate"} -> "Immutable image" [label="shared"]
"Duplicate" -> "New image" [style=dashed,label="replacement"]
```

## Worked example

Start with one caption Draft and a background containing 1,024 bytes. Duplicate the document and change the copied caption to Final. Both still share a background. Replacing the duplicate's background with 512 fresh bytes breaks only that shared link. The original retains its caption and its larger background.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <vector>
#include <string>
#include <memory>
#include <iostream>
#include <cassert>
using Pixels = std::vector<unsigned char>;
class Slide {
    std::vector<std::string> captions{"Draft"};
    std::shared_ptr<const Pixels> photo;
public:
    explicit Slide(std::size_t n) : photo(std::make_shared<const Pixels>(n,0)) {}
    void rename(const std::string& s) { captions.at(0) = s; }
    void replace(std::size_t n) { photo = std::make_shared<const Pixels>(n,0); }
    bool shares(const Slide& other) const { return photo==other.photo; }
    std::string title() const { return captions.at(0); }
    std::size_t bytes() const { return photo->size(); }
};
int main() {
    Slide a(1024);
    Slide b = a;
    b.rename("Final");
    assert(a.shares(b) && a.title()=="Draft");
    std::cout << a.title() << " " << b.title() << " " << a.shares(b) << "\n";
    b.replace(512);
    std::cout << a.bytes() << " " << b.bytes() << " " << a.shares(b) << "\n";
    assert(!a.shares(b) && a.bytes()==1024 && b.bytes()==512);
}
```

```text
Draft Final 1
1024 512 0
```

## Reading the result

Copying requires work proportional to caption objects and text, plus a shared handle increment independent of image size. Replacing the image allocates and initializes the new bytes. If allocation fails before assignment the old handle remains intact. This is explicit replacement, not automatic copy-on-write. Concurrent edits to the same slide need synchronization even though the shared image is immutable.

## Interview questions

### Why compare both content and identity in the test?

Equal contents could be produced by two expensive allocations. The identity check confirms the intended sharing while the title check confirms isolation.

### What if an array stores pointers to mutable caption objects?

Copying the vector would copy handles and the captions would still be shared. Use value elements or clone each owned object.

### How would you clone a graph with cycles and shared editable nodes?

Maintain a map from original identity to new object. Register each new shell before following outgoing edges, then reuse the mapped clone for repeated visits. Choose non-owning back edges where appropriate.

## Revision

Mark each relationship as independent value, shared immutable data or borrowed reference. Verify both mutation isolation and intended sharing.
