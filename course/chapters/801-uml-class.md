{"id": "uml-class", "p": "lld", "g": "UML", "title": "Class", "level": "Beginner", "tags": ["Which thing does the reader borrow?", "UML"], "prerequisites": "Classes, private fields and basic collections", "related": ["lld-relationships", "lld-composition"], "sources": {"LLD lecture 4 · repository notes": "https://github.com/adityatandon15/Low-Level-Design-Course/blob/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2004/notes.pdf", "Coder Army · LLD lecture 4": "https://www.youtube.com/watch?v=nPJyyO9pb5s", "About the Unified Modeling Language Specification Version 2.5.1": "https://www.omg.org/spec/UML/2.5.1/", "Unified Modeling Language (UML) Diagrams - GeeksforGeeks": "https://www.geeksforgeeks.org/system-design/unified-modeling-language-uml-introduction/"}, "date": "2026-12-31"}

## Which thing does the reader borrow?

The catalog has one entry for a textbook and the library has two physical copies. Sam borrows one. A single available flag on the title produces an immediate contradiction. The same book is on loan to Sam and available to another reader. The first job of a class diagram is to make it possible to express both facts.

A class diagram describes the types of things a system can contain, what they know and what operations they offer. Start from a sentence a librarian can verify. A copy belongs to one title and can have at most one current loan. A title may be catalogued before any copies arrive. Keep the title record even after its last copy is withdrawn. This gives a plain association between Title and Copy. For this small in-memory example a copy owns its current Loan value. Returning the copy ends that value's lifetime. Historical loans would need a different owner.

## Read the boxes and ends

A rectangle has a name, attributes and operations. A plus marks public access, a minus private access and a hash protected access. An attribute names a property and its type. An operation includes its parameters and result. Show the decisions an object protects. Listing every getter can obscure the important operation, here the single attempt to borrow.

Read the number beside Copy from the perspective of one Title. The range 0..* allows any number of copies. The 1 at the other end requires exactly one title per copy. A filled diamond sits at the exclusive whole. In this model only a live loan is shown. Its borrower is represented by an ID.

```dot
graph [ranksep=0.95]
node [shape=record,style=filled]
t [label="{Title|+ name : String\l}"]
c [label="{Copy|− id : Integer\l|+ borrow(member : Integer) : Boolean\l+ available() : Boolean\l}"]
l [label="{Loan|+ member : Integer\l}"]
t -> c [dir=none,taillabel="1",headlabel="0..*",labeldistance=1.65,labelangle=45]
c -> l [dir=both,arrowtail=diamond,arrowhead=none,taillabel="1",headlabel="0..1",labeldistance=1.65,labelangle=45]
```

## Worked example

Place copies 41 and 42 under one title. Initially each has zero current loans. Borrowing 41 for member 7 moves just that copy to one. A second borrower requesting 41 would create two links at a 0..1 end, so the request must fail. Copy 42 remains free. The class diagram permits these outcomes. It does not specify which concurrent request should win.

A C++ reference expresses the required title link. It is valid because the catalog value outlives the copies in this program. A unique pointer expresses exclusive ownership and the possibility of an absent current loan. Keeping a second mutable availability flag would add a consistency problem.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <string>
#include <memory>
#include <cassert>
struct Title { std::string name; };
struct Loan { int member; };
class Copy {
    const Title& title;
    const int id;
    std::unique_ptr<Loan> current;
public:
    Copy(const Title& t, int number) : title(t), id(number) {}
    Copy(const Copy&) = delete;
    bool available() const { return !current; }
    bool borrow(int member) {
        if (member<=0 || current) return false;
        current = std::make_unique<Loan>(Loan{member});
        return true;
    }
    void print() const {
        std::cout << title.name << " " << id << " "
                  << (current ? current->member : 0) << "\n";
    }
};
int main() {
    Title book{"Networks"};
    Copy a(book,41), b(book,42);
    bool first=a.borrow(7), next=a.borrow(8);
    assert(first && !next && !a.available() && b.available());
    a.print(); b.print();
}
```

```text
Networks 41 7
Networks 42 0
```

## Reading the result

Zero in the output denotes no active borrower. The failed attempt leaves member 7 attached to 41. Both objects display the same title because they refer to the same catalog value. The borrow decision uses constant state and bounded work, apart from allocation. A full catalog needs an index for copy IDs. Positive unique IDs and stable title lifetimes are responsibilities of that catalog.

A sequence of checking and creating is safe here only because the caller is single-threaded. With concurrent desks, enforce one active loan per copy in a transaction, or serialize access to the copy. The diamond gives no locking guarantee. A historical design could keep loans in an independent ledger with start and return times, then derive the current link.

## Interview questions

### Why draw two classes for a single book?

Bibliographic facts are shared while barcode, damage and availability belong to a particular physical item. Repeating every title field on the copies makes corrections harder.

### Is every one-to-many relationship composition?

Multiplicity counts links. Composition adds an exclusive whole-part commitment. A title and its physical items can have independent management lifetimes, so a plain association is appropriate here.

### What change would force a redesign of the Loan edge?

An audit requirement that retains past loans after a copy is retired. Store durable loan identities independently, retain their copy reference and constrain only the active subset to at most one.

## Revision

Read a class diagram in both directions. Validate identity, multiplicity and ownership separately, then identify which operation enforces the constraint.
