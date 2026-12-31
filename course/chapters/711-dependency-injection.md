{"id": "dependency-injection", "p": "lld", "g": "Principles", "title": "Dependency injection", "level": "Intermediate", "tags": ["Assemble a repeatable code generator at the application boundary", "Principles"], "prerequisites": "Constructors, interfaces and ownership", "related": ["dip", "lld-abstraction"], "sources": {"Inversion of Control Containers and the Dependency Injection pattern": "https://martinfowler.com/articles/injection.html", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Assemble a repeatable code generator at the application boundary

A classroom app assigns a visible queue number to each new appointment. The first design constructs a global sequence inside the booking method. Tests interfere with one another because the second test starts after the first test's final number. Two branches cannot have independent counters without manipulating global state.

Dependency injection means providing a collaborator from outside the consumer. Constructor injection is useful when the collaborator is required for the object's entire lifetime. A method parameter suits a dependency needed for one operation. A setter introduces a state where a required dependency might be missing, so it needs a clear initialization protocol.

Here each desk receives a number source. The entry point chooses whether desks share a source or have separate sequences. The number is a short-lived display ticket for one local queue. No claim of cross-process uniqueness or security is needed.

```dot
"Application setup" -> "Counter from 40"
"Application setup" -> "Counter from 1"
"Counter from 40" -> {"Desk A" "Desk B"} [label="shared"]
"Counter from 1" -> "Independent desk"
```

## Worked example

Desk A requests ticket 40. Desk B shares the source and receives 41. An independent desk starting at 1 gets 1. Returning to desk A yields 42. A test can construct a fresh source at any chosen boundary and reproduce exactly the same sequence.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <cassert>
#include <iostream>
#include <stdexcept>
struct Numbers {
    virtual int take() = 0;
    virtual ~Numbers() = default;
};
class Counter : public Numbers {
    int current;
public:
    explicit Counter(int first) : current(first) {
        if (first<1 || first>999) throw std::invalid_argument("first");
    }
    int take() override {
        if (current>999) throw std::overflow_error("queue full");
        return current++;
    }
};
class Desk {
    Numbers& numbers;
public:
    explicit Desk(Numbers& n) : numbers(n) {}
    int issue() { return numbers.take(); }
};
int main() {
    Counter shared(40), independent(1);
    Desk a(shared), b(shared), c(independent);
    int x=a.issue(), y=b.issue(), z=c.issue(), w=a.issue();
    std::cout << x << " " << y << " " << z << " " << w << "\n";
    assert(x==40 && y==41 && z==1 && w==42);
    Counter last(999);
    Desk end(last);
    end.issue();
    try { end.issue(); assert(false); }
    catch (const std::overflow_error& e) { std::cout << e.what() << "\n"; }
}
```

```text
40 41 1 42
queue full
```

## Reading the result

The reference is mandatory and non-owning. The sources are declared before their desks and destroyed afterward. Increment and limit checks take constant time. Separate counters provide test isolation. A shared counter for concurrent desks requires an atomic bounded issuance operation, and a durable multi-process service needs coordination outside this local object graph.

## Interview questions

### Is injecting a concrete Counter still dependency injection?

Yes. Injection describes how the object receives a collaborator. Depending on an abstraction is a separate architectural decision.

### How does a service locator differ?

The consumer asks a registry for its collaborator. That can hide required dependencies from the constructor and make tests depend on registration state.

### How can a singleton consumer accidentally outlive its dependency?

It might retain a reference to a request-scoped source. Align lifetimes, inject a factory with the right scope or move the borrowing call into the request itself.

## Revision

Choose the dependency's scope and ownership at assembly time. Inject required collaborators through construction and test shared and independent configurations.
