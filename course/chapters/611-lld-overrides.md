{"id": "lld-overrides", "p": "lld", "g": "Object model", "title": "Overload and override", "level": "Intermediate", "tags": ["When a new overload hides a working operation", "Object model"], "prerequisites": "Overload resolution and virtual dispatch", "related": ["operators", "lld-dispatch"], "sources": {"Coder Army · LLD lecture 3": "https://www.youtube.com/watch?v=KGOEK0-XBIg", "LLD lecture 3 · repository notes": "https://github.com/adityatandon15/Low-Level-Design-Course/blob/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2003/notes.pdf", "Function Overriding in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/function-overriding-in-cpp/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## When a new overload hides a working operation

A notification service provides a convenience operation taking a message and a virtual operation taking a message plus a copy count. A derived sender overrides only the second. A call with one argument through a base reference works, yet the same expression through the derived type fails to compile. Where did the convenience method go?

In C++, introducing a name in the derived class can hide the base overload set during unqualified lookup. Overload resolution then sees only the visible candidates. An override does not automatically import the sibling methods. A using declaration can restore them. The override specifier separately checks that a virtual signature matches.

A cleaner design can also use distinct names such as sendOnce and deliverCopies. The trade-off is API verbosity versus the chance of confusion when signatures evolve. Another trap is changing default arguments in virtual overrides because defaults are selected using the static declaration visible to the caller.

```dot
"send with one argument" -> "Base convenience overload" [label="using restores lookup"]
"Base convenience overload" -> "Virtual two-argument call"
"send with two arguments" -> "Virtual two-argument call"
"Virtual two-argument call" -> "Recorder override"
```

## Worked example

Send A using the derived object with no count. The restored overload forwards one copy to the override. Send B through the base reference and receive one more. Send C with an explicit count of two. An invalid zero count adds nothing. The recorded sequence should be ABCC.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <cassert>
#include <string>
struct Sender {
    void send(char ch) { send(ch,1); }
    virtual void send(char ch, int copies) = 0;
    virtual ~Sender() = default;
};
class Recorder : public Sender {
    std::string log;
public:
    using Sender::send;
    void send(char ch, int copies) override {
        if (copies < 1 || copies > 4) return;
        log.append(copies,ch);
    }
    const std::string& history() const { return log; }
};
int main() {
    Recorder r;
    Sender& base = r;
    r.send('A');
    base.send('B');
    base.send('C',2);
    r.send('D',0);
    std::cout << r.history() << "\n";
    assert(r.history()=="ABCC");
}
```

```text
ABCC
```

## Reading the result

The one-argument overload is nonvirtual. Its internal two-argument call still dispatches on the live recorder. Removing the using line breaks the first call at compile time. Appending k characters takes amortized work proportional to k and storage grows with the entire log. The history reference borrows internal state. A snapshot copy is safer across threads and object destruction.

## Interview questions

### Does the using declaration implement a missing override?

No. It exposes inherited names to lookup. The derived class must still supply the pure virtual operation to be instantiated.

### What if the derived method adds a const qualifier?

It no longer matches this nonconst virtual declaration. The override specifier catches the mistake during compilation.

### How do you avoid inconsistent default copy counts?

Put the default in a single nonvirtual forwarding overload and route through an explicitly parameterized virtual operation. Test calls through both concrete and abstract views.

## Revision

Follow lookup, then overload resolution, then virtual dispatch. Use override for matching and using for the inherited overload set.
