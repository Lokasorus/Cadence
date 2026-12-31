{"id": "lld-contracts", "p": "lld", "g": "Object model", "title": "Interfaces and abstract classes", "level": "Intermediate", "tags": ["Separate a delivery capability from a reusable workflow", "Object model"], "prerequisites": "Pure virtual methods and composition", "related": ["abstract-classes", "lld-abstraction"], "sources": {"Coder Army · LLD lecture 2": "https://www.youtube.com/watch?v=QbGoqAgP_zg", "LLD lecture 2 · repository notes": "https://github.com/adityatandon15/Low-Level-Design-Course/blob/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2002/Notes.pdf", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Separate a delivery capability from a reusable workflow

A notification module supports a local inbox and a text gateway. Both can accept a message. Only the gateway needs a length limit and a transport-specific submission step. Putting all delivery details into one base class burdens the inbox with configuration it never uses.

Give callers a minimal interface with a single send operation. For transports that genuinely share validation, introduce an abstract intermediate class. Its final override implements the fixed sequence and delegates the varying step to a pure virtual hook. An inbox can implement the interface directly. In C++ these are both classes. Interface here describes a design role rather than a distinct language keyword.

Define what success means before writing adapters. Here true means local acceptance for processing. A rejection has no effect. It says nothing about eventual human receipt. If callers need a delivery receipt, add a separate operation and identity.

```dot
"Sender contract" -> {"Inbox" "Validated transport"} [dir=back,arrowtail=empty]
"Validated transport" -> "Short channel" [dir=back,arrowtail=empty]
"Validated transport" -> "Validate then submit" [label="fixed order"]
```

## Worked example

Offer the empty string, OK and HELLO to a four-byte channel. The channel rejects the first and third messages before its submission hook. The inbox also rejects the empty input but accepts both nonempty values. Both can honor the same interface because callers already handle length-based refusal.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <cassert>
#include <iostream>
#include <string>
#include <vector>
struct Sender {
    virtual bool send(const std::string&) = 0;
    virtual ~Sender() = default;
};
class Validated : public Sender {
    virtual void submit(const std::string&) = 0;
public:
    bool send(const std::string& s) final {
        if (s.empty() || s.size()>4) return false;
        submit(s);
        return true;
    }
};
class ShortChannel : public Validated {
    std::vector<std::string> queue;
    void submit(const std::string& s) override { queue.push_back(s); }
public:
    std::size_t count() const { return queue.size(); }
};
class Inbox : public Sender {
    std::vector<std::string> items;
public:
    bool send(const std::string& s) override {
        if (s.empty()) return false;
        items.push_back(s);
        return true;
    }
};
int main() {
    ShortChannel shortOne;
    Inbox inbox;
    Sender* options[] = {&shortOne,&inbox};
    for (Sender* channel : options) {
        bool a = channel->send(""), b = channel->send("OK");
        bool c = channel->send("HELLO");
        std::cout << a << b << c << "\n";
        assert(!a && b && c==(channel==&inbox));
    }
    assert(shortOne.count()==1);
}
```

```text
010
011
```

## Reading the result

The hook receives only valid payloads. Copying a message costs linear time in its byte count, with amortized vector insertion. Both queues grow with retained content. The example treats allocation failure as an exception and ordinary policy rejection as false. Real delivery needs bounded queues, concurrency control and explicit failure results. A validation decorator is an alternative when independent policies must compose.

## Interview questions

### Why make send final in the intermediate class?

It prevents concrete transport implementations from bypassing the shared validation sequence through an override.

### Can an interface promise identical acceptance across channels?

Only if all supported channels can satisfy the same preconditions. This contract explicitly permits rejection by channel policy.

### When should shared behavior move out of the base?

If validation varies independently of submission or needs different combinations, a reusable wrapper or policy object avoids a growing inheritance tree.

## Revision

Use a small interface for the client's capability. Add a shared abstract workflow only for implementations with the same ordering and invariants.
