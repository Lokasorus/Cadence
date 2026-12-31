{"id": "uml-multiplicity", "p": "lld", "g": "UML", "title": "Relations and multiplicity", "level": "Intermediate", "tags": ["Read a relationship from both ends", "UML"], "prerequisites": "Class and object diagrams, sets and keys", "related": ["uml-class", "uml-object", "lld-relationships"], "sources": {"LLD lecture 4 · repository notes": "https://github.com/adityatandon15/Low-Level-Design-Course/blob/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2004/notes.pdf", "Coder Army · LLD lecture 4": "https://www.youtube.com/watch?v=nPJyyO9pb5s", "About the Unified Modeling Language Specification Version 2.5.1": "https://www.omg.org/spec/UML/2.5.1/", "Unified Modeling Language (UML) Diagrams - GeeksforGeeks": "https://www.geeksforgeeks.org/system-design/unified-modeling-language-uml-introduction/"}, "date": "2026-12-31"}

## Read a relationship from both ends

A library permits up to three active loans per member. A copy can have at most one active loan. A member can borrow the same copy again in a later semester. A single set of member-copy pairs loses the distinction between two visits. Give each loan its own identity, start and end. Distinguish all historical links from the active subset.

Multiplicity is an interval of permitted counts at an end of a relationship. The lower bound describes necessity and the upper bound describes capacity. A lone 1 means exactly one. A star permits zero or more. To read the number next to Loan, hold a single object at the other end fixed and count how many Loan instances can link to it. Reverse the question to read the other end.

## Which arrow and which count?

An association describes links. Generalization uses a hollow triangle pointing to a more general classifier. A dependency is dashed and points to a supplier. Composition adds a filled diamond at the exclusive owner. None of these substitutes for a count. In this model a permanent loan record links one member and one copy. The librarian can retain an archived copy record even after removing the physical book. Ordinary associations preserve that choice.

The diagram shows history. The extra constraints restrict loans whose end is still absent. Writing 0..1 beside all historical loans would mistakenly prohibit a second checkout forever.

```dot
graph [ranksep=.95]
node [shape=record,style=filled]
m [label="{Member|id : Integer}"]
l [label="{Loan|id : Integer\lstart : Day\lend : Day [0..1]\l}"]
c [label="{Copy|barcode : Integer}"]
edge [dir=none,labeldistance=1.7,labelangle=45]
m -> l [taillabel="1",headlabel="0..*"]
l -> c [taillabel="0..*",headlabel="1"]
n [shape=note,label="Active loans only\nMember at most 3\nCopy at most 1"]
l -> n [style=dashed,label="constraints"]
```

## Worked example

Loan 1 links member 7 and copy 41 on days [1,5). Loan 2 links the same pair beginning day 5. Returning and borrowing at the boundary is legal under the half-open convention. Opening loan 3 for member 8 and copy 41 on day 6 while loan 2 is still open violates the copy constraint. A fourth simultaneous loan to member 7 on another copy violates the member limit.

Use a chronological event sweep. A return contributes −1 and an issue contributes +1. Order returns before issues at the same time. Cross-check both endpoint counts after each change. This tests the entire supplied history instead of merely looking at the rows still open today.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <algorithm>
#include <map>
#include <set>
#include <tuple>
#include <vector>
#include <iostream>
#include <cassert>
struct Loan { int id,member,copy,start,end; };
bool valid(const std::vector<Loan>& rows) {
    using Event=std::tuple<int,int,int,int>;
    std::vector<Event> events;
    std::set<int> ids;
    for (auto l : rows) {
        if (!ids.insert(l.id).second || l.start<0 || l.member<=0 || l.copy<=0)
            return false;
        events.emplace_back(l.start,1,l.member,l.copy);
        if (l.end!=-1) {
            if (l.end<=l.start) return false;
            events.emplace_back(l.end,-1,l.member,l.copy);
        }
    }
    std::sort(events.begin(),events.end());
    std::map<int,int> members,copies;
    for (const auto& e : events) {
        int day,d,m,c;
        std::tie(day,d,m,c)=e;
        members[m]+=d; copies[c]+=d;
        if (members[m]>3 || copies[c]>1) return false;
    }
    return true;
}
int main() {
    std::vector<Loan> a{{1,7,41,1,5},{2,7,41,5,-1}};
    std::cout << valid(a) << "\n";
    a.push_back({3,8,41,6,-1});
    std::cout << valid(a) << "\n";
    a.pop_back();
    for (int i=0;i<3;++i) a.push_back({4+i,7,42+i,6,-1});
    std::cout << valid(a) << "\n";
    assert(!valid(a));
    assert(!valid({{1,7,41,1,5},{2,8,41,4,6}}));
}
```

```text
1
0
0
```

## Reading the result

Minus one represents an absent end. Requiring a strictly later end prevents a zero-duration return from sorting before its own issue. The final assertion catches a violation hidden in two already completed loans. Sorting up to twice as many events as records and updating two maps costs O(n log n) time with O(n) space. This offline audit assumes a registry has already checked that positive IDs refer to real members and copies.

A live system should avoid replaying all history on each checkout. Keep authoritative current claims and a guarded member quota in one transaction. Periodic audits like this one can detect drift after imports. Protecting only the unique copy key leaves room for two different copies to take the last slot in one member's allowance.

## Interview questions

### Can the same two endpoints have multiple links?

A distinct Loan identity can record repeated visits between the same pair. A plain set of pairs cannot distinguish them. Make the required identity explicit.

### Why do returns sort first at equal timestamps?

The old interval excludes its end, so capacity is free for a new interval starting there. Reversing that order would manufacture an overlap.

### How would you audit a policy that changed last year?

Include policy changes as effective-dated events. Specify whether existing loans are grandfathered. Applying today's quota to historical events could report false violations.

## Revision

Read each association end while holding one opposite instance fixed. Separate lifetime multiplicity from conditional constraints and verify both current and historical boundary cases.
