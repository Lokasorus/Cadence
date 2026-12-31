{"id": "uml-object", "p": "lld", "g": "UML", "title": "Object", "level": "Beginner", "tags": ["Freeze the lending desk at one instant", "UML"], "prerequisites": "Class diagrams and object identity", "related": ["uml-class", "lld-objects"], "sources": {"About the Unified Modeling Language Specification Version 2.5.1": "https://www.omg.org/spec/UML/2.5.1/", "Unified Modeling Language (UML) Diagrams - GeeksforGeeks": "https://www.geeksforgeeks.org/system-design/unified-modeling-language-uml-introduction/", "LLD lecture 4 · repository notes": "https://github.com/adityatandon15/Low-Level-Design-Course/blob/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2004/notes.pdf"}, "date": "2026-12-31"}

## Freeze the lending desk at one instant

A design review agrees that one title may have many copies. A bug still shows both copies as unavailable after a single checkout. A class diagram cannot tell us which instances are linked in this failing execution. Draw an object diagram of the smallest snapshot that reproduces it.

An object diagram describes instances, values in their slots and actual links at a chosen instant. The underlined heading gives an instance name followed by its classifier. A named object such as c41 is one particular copy. Its slot id = 41 records a value. Two instances can have identical values and still be distinct. A line between instances stands for an actual link allowed by an association in the type model.

Treat the extent of the snapshot carefully. A sketch that omits unrelated objects cannot prove the omitted objects do not exist. For this exercise declare the snapshot complete for copies 41 and 42 and their current loans. An absent current-loan link for 42 now means free. The title's name is shared by both copies.

```dot
node [shape=box,style=filled]
title [label=<<U>t : Title</U><BR/>name = Networks>]
a [label=<<U>c41 : Copy</U><BR/>id = 41>]
b [label=<<U>c42 : Copy</U><BR/>id = 42>]
loan [label=<<U>l9 : Loan</U><BR/>member = 7>]
{rank=same; a;b}
title -> {a b} [dir=none]
a -> loan [dir=none,label="current"]
```

## Worked example

At 10:00 loan 9 connects copy 41 to member 7. At 10:05 a proposed snapshot adds loan 10 for the same copy without closing loan 9. Both loans have different IDs. Unique loan IDs alone do not catch the error. Grouping links by the copy endpoint reveals two current loans in a place where only one is legal.

The checker below accepts a complete set of copy IDs and a list of loan objects. A list preserves contradictory records long enough to diagnose them. Loading records directly into a map keyed by copy would overwrite one of the conflicting facts.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <cassert>
#include <iostream>
#include <set>
#include <vector>
#include <string>
struct Loan { int id, copy, member; };
std::string inspect(const std::set<int>& copies,
                    const std::vector<Loan>& loans) {
    std::set<int> ids, linked;
    for (auto row : loans) {
        if (!ids.insert(row.id).second) return "duplicate loan";
        if (!copies.count(row.copy)) return "unknown copy";
        if (!linked.insert(row.copy).second) return "two active loans";
    }
    return "free "+std::to_string(copies.size()-linked.size());
}
int main() {
    std::set<int> copies{41,42};
    std::vector<Loan> rows{{9,41,7}};
    std::cout << inspect(copies,rows) << "\n";
    rows.push_back({10,41,8});
    std::cout << inspect(copies,rows) << "\n";
    rows.back().copy=42;
    std::cout << inspect(copies,rows) << "\n";
    assert(inspect(copies,{{9,99,7}})=="unknown copy");
    assert(inspect(copies,{{9,41,7},{9,42,7}})=="duplicate loan");
}
```

```text
free 1
two active loans
free 0
```

## Reading the result

The linked set tracks which copy endpoints have already appeared. A repeated endpoint fails independently of loan identity. Moving the second link to 42 restores a valid snapshot with no free copy. The code checks the copy side only. A full validator would also verify a member registry and uniqueness of the input copy records before constructing a set.

With c copies and l active loans, tree membership and insertion cost O(l log(c+l+1)) time and O(l) extra space. A consistent database snapshot matters. Combining an old loan list with a newer copy list could create an apparent orphan even when each individual transaction was valid.

## Interview questions

### Why underline an instance heading?

It distinguishes an instance specification from its classifier. Copy describes all such objects while c41 names a particular one in the snapshot.

### Can a correct object diagram prove the design is correct?

It demonstrates one possible instance configuration. Additional boundary snapshots can refute a faulty rule, but one legal state cannot prove every transition is safe.

### Can a valid snapshot still result from an illegal checkout?

Yes. A blocked member might have obtained the only loan on 41. The shape looks valid while the transition violated authorization. Check the request sequence and the preconditions at the time of the decision.

## Revision

Name the instant and scope, draw identities separately from values, count actual links and compare them with the class constraints before diagnosing behavior.
