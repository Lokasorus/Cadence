{"id": "uml-component", "p": "lld", "g": "UML", "title": "Component", "level": "Intermediate", "tags": ["Which component can say the loan is real?", "UML"], "prerequisites": "Interfaces, transactions and dependency inversion", "related": ["dip", "uml-sequence"], "sources": {"About the Unified Modeling Language Specification Version 2.5.1": "https://www.omg.org/spec/UML/2.5.1/", "Unified Modeling Language (UML) Diagrams - GeeksforGeeks": "https://www.geeksforgeeks.org/system-design/unified-modeling-language-uml-introduction/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Which component can say the loan is real?

A kiosk, a mobile client and a librarian's desktop all need to check out a copy. Each application once updated availability directly. When the policy changed to permit one active loan per copy, every client had to be patched. An offline kiosk still wrote the old record shape. The system lacked an authoritative boundary.

A component diagram identifies modular units with provided and required interfaces. A provided interface states a service a component offers. A required interface states what it needs from its surroundings. A provided interface can be drawn as a ball and a required one as a socket. Here we use the expanded rectangle notation. A dashed line ending in a hollow triangle realizes an interface. A dashed open arrow points toward an interface the client uses.

## Draw a boundary around the invariant

The desk needs a borrowing operation. Circulation implements it and requires a store capable of claiming a copy. A ledger adapter provides that operation. It owns the indivisible acceptance decision. A get method followed by a separate put would move a race into the public contract. A component can be a module within one process. A separate machine, operating system or deployment unit is a different modeling choice.

```dot
node [shape=rect,style=filled]
desk [label="«component»\nDesk"]
borrow [label="«interface»\nBorrow"]
circ [label="«component»\nCirculation"]
claim [label="«interface»\nClaimStore"]
ledger [label="«component»\nLedger"]
edge [style=dashed]
desk -> borrow [arrowhead=vee,label="uses"]
borrow -> circ [dir=back,arrowtail=empty,label="provides"]
circ -> claim [arrowhead=vee,label="uses"]
claim -> ledger [dir=back,arrowtail=empty,label="provides"]
```

## Worked example

Two desk clients share one circulation component. A malformed ID fails validation without a storage call. A valid request for 41 succeeds, another is rejected as busy, and an unavailable storage adapter produces a third outcome. A caller should be able to tell whether to correct the input, choose another copy or wait for the service to recover.

The offline fixture distinguishes storage unavailable before any attempt from a completed business rejection. If a timeout happens after sending a real claim, the outcome could instead be unknown. Use the operation-key protocol in the sequence chapter to resolve that case.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <cassert>
#include <iostream>
#include <map>
#include <string>
enum class Outcome { Created, Busy, Unavailable };
struct ClaimStore {
    virtual Outcome tryClaim(int copy,int member)=0;
    virtual ~ClaimStore()=default;
};
class Ledger : public ClaimStore {
    std::map<int,int> loans;
public:
    Outcome tryClaim(int c,int m) override {
        return loans.emplace(c,m).second ? Outcome::Created : Outcome::Busy;
    }
};
struct Down : ClaimStore {
    Outcome tryClaim(int,int) override { return Outcome::Unavailable; }
};
struct Borrow {
    virtual std::string checkout(int copy,int member)=0;
    virtual ~Borrow()=default;
};
class Circulation : public Borrow {
    ClaimStore& store;
public:
    explicit Circulation(ClaimStore& s): store(s) {}
    std::string checkout(int c,int m) override {
        if (c<=0 || m<=0) return "invalid";
        auto result=store.tryClaim(c,m);
        if (result==Outcome::Unavailable) return "offline";
        return result==Outcome::Created ? "issued" : "busy";
    }
};
std::string desk(Borrow& service,int member) {
    return service.checkout(41,member);
}
int main() {
    Ledger db; Down down;
    Circulation online(db), offline(down);
    for (int member : {0,7,8}) std::cout << desk(online,member) << "\n";
    std::cout << desk(offline,7) << "\n";
    assert(desk(online,8)=="busy" && desk(offline,7)=="offline");
}
```

```text
invalid
issued
busy
offline
```

## Reading the result

The desk depends on Borrow. Circulation depends on ClaimStore. Assembly in main selects the concrete adapter, so a storage failure can be exercised without changing the desk. The ledger costs O(log n) comparisons per insertion and O(n) space. Its map is strictly single-threaded. A real adapter must serialize conflicting requests and authenticate the caller.

Moving the ledger across a network introduces timeout, compatibility and observability concerns even when a diagram of the interfaces looks unchanged. Put the contract under test against each adapter. Include a two-caller test that verifies a single winner and a failure test that checks the client does not announce success prematurely.

## Interview questions

### Why does the triangle point toward the interface?

The implementing component realizes the behavior specified by that interface. The direction describes the type relationship, independent of the direction in which calls execute.

### Can two components share a library?

Yes. A shared value type or protocol can be appropriate. Sharing mutable storage internals can undermine the boundary when it allows clients to bypass invariants.

### When would you split notifications out of circulation?

If delivery can be delayed and has independent scaling or failure behavior, commit a delivery intent with the loan and let a separate consumer handle retries. Keep the loan decision authoritative in circulation.

## Revision

Identify the component responsible for each invariant. Label what it offers, what it requires and the outcomes that remain meaningful across adapter changes.
