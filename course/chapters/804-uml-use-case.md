{"id": "uml-use-case", "p": "lld", "g": "UML", "title": "Use case", "level": "Beginner", "tags": ["Decide what the lending system owes each actor", "UML"], "prerequisites": "Actors, requirements and preconditions", "related": ["uml-sequence", "engineering"], "sources": {"Use Case Diagram - Unified Modeling Language (UML) - GeeksforGeeks": "https://www.geeksforgeeks.org/system-design/use-case-diagram/", "About the Unified Modeling Language Specification Version 2.5.1": "https://www.omg.org/spec/UML/2.5.1/", "Unified Modeling Language (UML) Diagrams - GeeksforGeeks": "https://www.geeksforgeeks.org/system-design/unified-modeling-language-uml-introduction/"}, "date": "2026-12-31"}

## Decide what the lending system owes each actor

A member requests a renewal. A librarian can also process a renewal at the desk. A first sketch contains Log in, Click green button, Open database and Run query. Those names mix implementation steps with user goals. Ask what would still matter if a phone app were replaced by a kiosk. The member wants more time with a book and needs an unambiguous outcome.

A use case describes behavior offered by the subject to achieve an observable goal. A rectangle marks the subject's boundary. Actors are external roles interacting with that subject. A single person can play different roles. A database internal to the lending service is an implementation detail in this view. An independently operated notification service could be an external supporting actor.

## Read the dashed arrows

An include dependency points from a base use case to behavior it incorporates. Both Borrow and Renew require a standing check here. An extend dependency points from a conditional addition to a base that remains meaningful without the addition. Email receipt extends Renew at the confirmation point when the member opts in. Neither arrow gives the detailed call order. The accompanying scenario supplies that detail.

```dot
graph [ranksep=0.58]
actor [shape=box,label="«actor»\nMember"]
staff [shape=box,label="«actor»\nLibrarian"]
subgraph cluster_service {
label="Library lending service";color="#7765be"
node [shape=ellipse]
b [label="Borrow"]; r [label="Renew"]; v [label="Check standing"]; e [label="Email receipt"]
b -> v [style=dashed,arrowhead=vee,label="«include»"]
r -> v [style=dashed,arrowhead=vee,label="«include»"]
e -> r [style=dashed,arrowhead=vee,label="«extend»\n[opted in]"]
}
actor -> {b r} [dir=none]; staff -> r [dir=none]
```

## Worked example

Assume the caller has already been identified and is allowed to manage the loan. A valid loan may be extended once by seven days. A member in good standing requests renewal on day 10 for a copy due on day 14. The new due day is 21. Receipt delivery is optional. A blocked account, another reader's hold or an exhausted renewal allowance produces an explanation and leaves the loan unchanged.

The executable scenario records whether to request a receipt. It never contacts an external service. This separates the success condition of renewal from the availability of the delivery channel.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <cassert>
#include <iostream>
#include <string>
struct Loan { int due; bool used=false; };
struct Result { std::string status; bool receipt; };
bool goodStanding(bool blocked) { return !blocked; }
Result renew(Loan& l,int today,bool blocked,bool waiting,bool opted) {
    if (!goodStanding(blocked)) return {"blocked",false};
    if (waiting) return {"reserved",false};
    if (today>l.due || l.used) return {"ineligible",false};
    l.due+=7; l.used=true;
    return {"renewed",opted};
}
int main() {
    Loan a{14}, b{14};
    auto print=[](Result r, const Loan& l) {
        std::cout << r.status << " " << l.due << " " << r.receipt << "\n";
    };
    print(renew(a,10,true,false,true),a);
    assert(a.due==14 && !a.used);
    print(renew(a,10,false,false,true),a);
    print(renew(a,10,false,false,true),a);
    print(renew(b,10,false,false,false),b);
    assert(a.due==21 && b.due==21);
}
```

```text
blocked 14 0
renewed 21 1
ineligible 21 0
renewed 21 0
```

## Reading the result

The two successful cases have the same due date and different receipt flags. That is evidence the extension is optional. The second attempt on a used loan cannot add another week. The example uses small integer days and constant local work. In a real service the waiting-list and standing checks need a defined consistency boundary. Record the intent to deliver a receipt alongside the change, then retry delivery independently.

One weakness of boolean arguments is that a caller can swap them. A named request object would make the scenario safer as more options are added. Build tests directly from the main path and each alternative in the written contract.

## Interview questions

### Can one person be both actors?

Yes. Roles describe interaction with the subject. A librarian borrowing personally acts as a member in that interaction.

### Why is checking standing not an optional extension?

The stated policy requires it every time. Modeling it as optional would permit a successful scenario that omits a mandatory rule.

### What changes if proof of renewal is mandatory?

The base success criteria must include creating durable proof. Sending a second copy by email can remain optional if another channel already provides the required proof.

## Revision

Name actor goals, draw the boundary, distinguish required reuse from conditional additions and derive observable success and failure cases.
