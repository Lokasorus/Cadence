{"id": "lld-inheritance", "p": "lld", "g": "Object model", "title": "Inheritance", "level": "Intermediate", "tags": ["Test a subtype with its least convenient input", "Object model"], "prerequisites": "Public inheritance and interface contracts", "related": ["inheritance-types", "lld-contracts"], "sources": {"Coder Army · LLD lecture 3": "https://www.youtube.com/watch?v=KGOEK0-XBIg", "LLD lecture 3 · repository notes": "https://github.com/adityatandon15/Low-Level-Design-Course/blob/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2003/notes.pdf", "Inheritance in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/inheritance-in-c/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Test a subtype with its least convenient input

A document service exposes an append-only log. Its contract says every nonempty message up to 80 characters is accepted while storage is available. A proposed ShortLog subclass accepts at most 20. Both have an append method, yet a caller that submits a valid 40-character message now fails. Public inheritance made a promise the new implementation cannot keep.

Look for a narrower capability the implementations can honestly share. A sink here reports its limit, accepts any nonempty line up to that limit and leaves its state unchanged on rejection. The caller checks whether a message fits. Alternatively, preserve the original 80-character contract and keep short destinations outside that hierarchy.

This redesign changes the API. Existing callers relying on 80 must be migrated deliberately. Reducing an existing promise without changing clients merely moves the bug. A destination with a different format can participate through an adapter if that adapter preserves every observable guarantee.

```dot
"Client" -> "Bounded sink" [label="asks limit"]
"Long destination" -> "Bounded sink" [arrowhead=empty]
"Short destination" -> "Bounded sink" [arrowhead=empty]
"Bounded sink" -> {"Accept within limit" "Reject without change"}
```

## Worked example

Run the same contract against limits 20 and 80. Write exactly the advertised number of bytes, then one extra byte and an empty record. Only the first call should add a record. A subclass that advertises 80 but rejects 40 would fail an interior-value check even if endpoint tests happened to pass.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <cassert>
#include <iostream>
#include <string>
#include <vector>
struct Sink {
    virtual std::size_t limit() const = 0;
    virtual bool append(const std::string&) = 0;
    virtual std::size_t size() const = 0;
    virtual ~Sink() = default;
};
class Memory : public Sink {
    const std::size_t capacity;
    std::vector<std::string> rows;
public:
    explicit Memory(std::size_t n) : capacity(n) {}
    std::size_t limit() const override { return capacity; }
    bool append(const std::string& s) override {
        if (s.empty() || s.size() > capacity) return false;
        rows.push_back(s);
        return true;
    }
    std::size_t size() const override { return rows.size(); }
};
void contract(Sink& sink) {
    auto n = sink.limit();
    for (std::size_t i = 0; i <= n+1; ++i) {
        auto before = sink.size();
        bool ok = sink.append(std::string(i,'x'));
        assert(ok == (i>0 && i<=n));
        assert(sink.size() == before + (ok ? 1 : 0));
    }
    std::cout << n << " " << sink.size() << "\n";
}
int main() { Memory a(20), b(80); contract(a); contract(b); }
```

```text
20 20
80 80
```

## Reading the result

A single parameterized class implements both limits because capacity alone does not justify two subclasses. The example uses ASCII and counts bytes. The loop deliberately checks every small input length and stores a quadratic total of bytes in the limit. Appending one line copies its payload plus amortized container work. Serialize writes if the same destination is shared.

## Interview questions

### Why is rejecting a 40-byte call a design failure in the original API?

The caller met the original precondition. A subtype cannot require a stronger one without breaking clients.

### Should a subclass silently truncate the line instead?

That weakens the guarantee that the stored record matches the supplied line. Truncation needs an explicit contract.

### How would you handle a sink with no stable maximum?

Model a different capability such as a negotiated reservation with a lifetime or an operation returning a detailed refusal. Avoid advertising a guarantee the implementation cannot maintain.

## Revision

Start with legal inputs and promised effects. Reuse the client contract across implementations and test boundaries, interior inputs and preserved state.
