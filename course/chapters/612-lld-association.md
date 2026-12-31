{"id": "lld-association", "p": "lld", "g": "Object model", "title": "Association", "level": "Intermediate", "tags": ["Link students and mentors without merging their lifetimes", "Object model"], "prerequisites": "IDs, sets and object lifetime", "related": ["lld-aggregation", "lld-composition"], "sources": {"Coder Army · LLD lecture 4": "https://www.youtube.com/watch?v=nPJyyO9pb5s", "LLD lecture 4 · repository notes": "https://github.com/adityatandon15/Low-Level-Design-Course/blob/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2004/notes.pdf", "Object Composition-Delegation in C++ with Examples - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/object-composition-delegation-in-c-with-examples/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Link students and mentors without merging their lifetimes

A mentoring service initially stores a full mentor object inside every student. When a mentor changes their display name, older students still show the previous name. The relationship is real, but the duplication makes it hard to tell which copy represents the mentor.

An association links independently identifiable objects. Specify multiplicity in both directions. Here a student may have at most one current mentor, while a mentor may advise many students. A map from student ID to mentor ID encodes the first constraint directly. A central catalog owns valid identities. Assignment changes the link, not the mentor.

The relationship can evolve into its own entity. Recording an assignment date, an end date, a role or a change reason requires more than replacing the map entry. Identify whether the requirement is current state, history or both before choosing storage.

```dot
"Student 7" -> "Mentor 2" [label="assigned"]
"Student 8" -> "Mentor 2" [label="assigned"]
"Student 7" -> "Mentor 3" [style=dashed,label="replacement"]
```

## Worked example

Students 7 and 8 both start under mentor 2. Moving student 7 to mentor 3 changes one map entry. Assigning an unknown mentor must preserve the old link. Detaching 8 leaves mentor 2 in the catalog so the next student can be assigned there.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <map>
#include <set>
#include <cassert>
class Registry {
    std::set<int> students{7,8};
    std::set<int> mentors{2,3};
    std::map<int,int> assigned;
public:
    bool link(int student, int mentor) {
        if (!students.count(student) || !mentors.count(mentor)) return false;
        assigned[student] = mentor;
        return true;
    }
    void detach(int student) { assigned.erase(student); }
    int mentorOf(int student) const { return assigned.at(student); }
};
int main() {
    Registry r;
    bool a = r.link(7,2), b = r.link(8,2);
    bool moved = r.link(7,3), unknown = r.link(7,99);
    assert(a && b && moved && !unknown);
    std::cout << r.mentorOf(7) << " " << r.mentorOf(8) << "\n";
    r.detach(8);
    bool again = r.link(8,2);
    assert(again && r.mentorOf(7)==3);
}
```

```text
3 2
```

## Reading the result

Catalog and relationship lookups take logarithmic time with tree containers. Storage grows with students, mentors and assignments. The query deliberately uses at to signal a missing link instead of inserting a fake mentor zero. A reverse listing scans the map unless another index is maintained. In persistent storage, enforce references and coordinate deletions with the chosen reassignment policy.

## Interview questions

### Why avoid pointers in this example?

Stable IDs can cross persistence boundaries and avoid dangling memory addresses. They still require referential integrity.

### How would a many-to-many requirement change the design?

Use unique student and mentor pairs, or an assignment table with that composite constraint. A single map value would discard additional mentors.

### How should two administrators resolve concurrent reassignment?

Version the assignment and accept an update only against the observed version. A conflict can then be shown instead of silently replacing a newer decision.

## Revision

State both multiplicities, choose a source of identity and specify what unlinking, replacement and deletion must preserve.
