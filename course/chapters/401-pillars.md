{"id": "pillars", "p": "book", "g": "OOP", "title": "Four pillars", "level": "Beginner", "tags": ["Protecting a printing budget", "OOP"], "prerequisites": "Functions, integers and references", "related": ["interfaces", "polymorphism"], "sources": {"C++ Classes and Objects - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/c-classes-and-objects/", "Abstraction in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/abstraction-in-cpp/", "Inheritance in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/inheritance-in-c/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Protecting a printing budget

Imagine a print shop with a prepaid page balance. Any caller can subtract from a public counter, including a caller that forgot to check the available balance. Put the rule next to the state it protects. **Encapsulation** makes a successful operation the only way an ordinary caller can change that balance. Its invariant is that remaining credit never falls below zero.

**Abstraction** defines what a customer can ask without knowing how the answer is produced. A charge policy answers how many credits one page consumes. **Inheritance** lets a concrete mono or color policy implement that public contract. **Polymorphism** lets the same printing operation call the appropriate policy through a base reference.

These choices solve independent problems. The balance object uses a policy temporarily. Inheriting the balance from a pricing policy would conflate owning credit with computing a charge. For two fixed prices a validated integer could be simpler. A policy becomes useful when pricing rules change independently of payment.

```dot
"Print account" -> "Rate contract" [label="uses"]
"Mono" -> "Rate contract" [arrowhead=empty]
"Color" -> "Rate contract" [arrowhead=empty]
"Print account" -> "Private credits" [label="guards"]
```

## Worked example

Start with four credits. One color page consumes three and leaves one. A second color request fails without a partial deduction. One mono page then consumes the last credit. Check the intermediate balance after rejection, because a final zero by itself would hide a mistaken deduction.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <cassert>
#include <iostream>
struct Rate {
    virtual int cost() const = 0;
    virtual ~Rate() = default;
};
struct Mono : Rate { int cost() const override { return 1; } };
struct Color : Rate { int cost() const override { return 3; } };
class Account {
    int credits = 4;
public:
    bool page(const Rate& rate) {
        int n = rate.cost();
        if (n <= 0 || n > credits) return false;
        credits -= n;
        return true;
    }
    int left() const { return credits; }
};
int main() {
    Account a;
    Mono m;
    Color c;
    const Rate* jobs[] = {&c, &c, &m};
    for (const Rate* r : jobs) {
        bool ok = a.page(*r);
        std::cout << ok << " " << a.left() << "\n";
        if (!ok) assert(a.left() == 1);
    }
    assert(a.left() == 0);
}
```

```text
1 1
0 1
1 0
```

## Reading the result

The account obtains a price once and validates it before changing state. Repeated calls to a variable price source could otherwise disagree. These policies cost constant time and the account stores one integer. References do not transfer ownership. A concurrent implementation needs to make checking and decrementing a single synchronized operation. A real printer would also define how to refund a failed job.

## A second case · Encapsulation and invariants

An invariant is a condition that must hold whenever clients can observe the object. Encapsulation puts the responsibility for maintaining it inside operations that understand the business rule. A constructor establishes valid initial state. A public method checks its preconditions before exposing a changed state.

A wallet starts at 50. Withdrawing 32 succeeds and leaves 18. A separate request for 60 from the original wallet fails and leaves 50. A useful test checks both the returned result and the unchanged balance on rejection.

A private balance alone cannot prevent two threads from approving the same money. Protect validation and deduction as one operation.

## Interview questions

### Does a private field alone guarantee encapsulation?

A public unchecked setter can still violate every rule. Design operations that preserve the invariant.

### Which line demonstrates dynamic dispatch?

Calling rate.cost() through the base reference selects the override on the actual policy object.

### How would you add a free promotional page?

Decide whether zero is a valid charge, update the contract and adjust the validation and tests. Simply adding a zero-valued implementation conflicts with the current rule.

## Revision

Name the protected state, the public promise, the implementations and the call where behavior varies.
