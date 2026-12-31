{"id": "uml-sequence", "p": "lld", "g": "UML", "title": "Sequence", "level": "Intermediate", "tags": ["Find the exact moment a checkout succeeds", "UML"], "prerequisites": "Objects, method calls and return values", "related": ["uml-class", "uml-object"], "sources": {"LLD lecture 4 · repository notes": "https://github.com/adityatandon15/Low-Level-Design-Course/blob/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2004/notes.pdf", "Coder Army · LLD lecture 4": "https://www.youtube.com/watch?v=nPJyyO9pb5s", "Unified Modeling Language (UML) Diagrams - GeeksforGeeks": "https://www.geeksforgeeks.org/system-design/unified-modeling-language-uml-introduction/", "About the Unified Modeling Language Specification Version 2.5.1": "https://www.omg.org/spec/UML/2.5.1/"}, "date": "2026-12-31"}

## Find the exact moment a checkout succeeds

Two desks show a free copy. Each asks whether it is available and both receive yes before either creates a loan. A static structure cannot expose this ordering error. A sequence diagram follows one scenario across collaborating participants. The vertical direction orders occurrences on each lifeline. A message constrains its send to precede its receipt. Horizontal alignment across unrelated participants alone is not a global clock.

Put an instance or role at the head of each dashed lifeline. A solid call arrow requests an operation. A dashed reply returns a result. An execution bar, when present, marks an interval of execution. An alt fragment groups competing paths under guards, while a loop fragment repeats a region. Draw just the successful path first. Then ask where a rejection, timeout or duplicate request can change the outcome.

The diagram below shows a synchronous checkout. The desk calls a coordinator, which asks the ledger to claim the copy in one operation. Display success only after the authoritative claim returns. The call to claim is the only place another desk can win the same copy.

```dot
graph [ranksep=0.38,nodesep=0.72]
{rank=same; d [label="Desk",group="d"]; s [label="Service",group="s"]; l [label="Ledger",group="l"]}
node [shape=point,width=.025,height=.025,label=""]
d1[group="d"];d4[group="d"];s1[group="s"];s2[group="s"];s3[group="s"];s4[group="s"];l2[group="l"];l3[group="l"]
edge [arrowhead=none,style=dashed,weight=20]
d -> d1 -> d4
s -> s1 -> s2 -> s3 -> s4
l -> l2 -> l3
edge [arrowhead=normal,style=solid,weight=1,constraint=false]
{rank=same; d1 -> s1 [label="1 borrow"]}
{rank=same; s2 -> l2 [label="2 claim"]}
{rank=same; s3 -> l3 [dir=back,arrowtail=vee,style=dashed,label="3 created"]}
{rank=same; d4 -> s4 [dir=back,arrowtail=vee,style=dashed,label="4 receipt"]}
```

## Worked example

The first request carries operation 100, copy 41 and member 7. The ledger records it but the desk loses the reply. A retry with the same identity and payload needs the original receipt. A different request for 41 gets busy. Reusing 100 with a different borrower is a conflict. A sequence diagram for the retry would include a branch at the lookup step that returns before a second claim.

The program serializes these interactions in one in-memory ledger. The transaction boundary would need durable support in a real service. The case includes a lost reply because losing a response and losing a write lead to quite different recovery decisions.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <map>
#include <string>
#include <iostream>
#include <cassert>
struct Request { int copy, member; };
struct Record { Request request; std::string outcome; };
class Ledger {
    std::map<int,Record> operations;
    std::map<int,int> claimed;
public:
    std::string claim(int key, Request r) {
        auto it=operations.find(key);
        if (it!=operations.end()) {
            auto old=it->second.request;
            if (r.copy!=old.copy || r.member!=old.member) return "conflict";
            return it->second.outcome;
        }
        std::string result=claimed.emplace(r.copy,r.member).second
            ? "receipt "+std::to_string(key) : "busy";
        operations.emplace(key,Record{r,result});
        return result;
    }
    std::size_t count() const { return claimed.size(); }
};
struct Service {
    Ledger& ledger;
    std::string borrow(int key,Request r) { return ledger.claim(key,r); }
};
int main() {
    Ledger l;
    Service s{l};
    s.borrow(100,{41,7});
    std::cout << s.borrow(100,{41,7}) << "\n";
    std::cout << s.borrow(101,{41,8}) << "\n";
    std::cout << s.borrow(100,{41,8}) << "\n";
    assert(l.count()==1);
}
```

```text
receipt 100
busy
conflict
```

## Reading the result

The ignored first return models a lost reply. The request history gives a stable answer even if a later operation changes availability. Map work is logarithmic in operation and copy counts. Memory grows with recorded keys. Define a retry horizon before expiring them. Here a busy result is final for that key. A new borrowing attempt requires a new key.

In a database commit the claim and operation record together. The two in-memory insertions provide no rollback on allocation failure. Scope the key to the authenticated client, enforce a unique active claim per copy and handle a competing insert by reading the recorded outcome. A diagram should make that boundary visible whenever it explains retry safety.

## Interview questions

### Does the vertical gap represent a measured delay?

Ordinary sequence diagrams express ordering. Add an explicit duration constraint or a separate timing diagram for a latency requirement.

### Why avoid a separate availability call as the authority?

Its answer can become stale before the write. It may still help display a hint, but the claim operation must decide atomically.

### How would you show a timeout followed by a retry?

Add an alternative for a missing reply and a bounded retry loop carrying the same operation key. Draw the replay lookup and the return of the original receipt without another mutation.

## Revision

Read down each lifeline and across every call. Locate the committed effect and trace a missing reply, a repeated request and a competing request.
