{"id": "lld-relationships", "p": "lld", "g": "Object model", "title": "Object relationships", "level": "Intermediate", "tags": ["Turn multiplicities into checks on a class roster", "Object model"], "prerequisites": "Associations, aggregation and composition", "related": ["lld-association", "lld-composition", "lld-dependency"], "sources": {"Coder Army · LLD lecture 4": "https://www.youtube.com/watch?v=nPJyyO9pb5s", "LLD lecture 4 · repository notes": "https://github.com/adityatandon15/Low-Level-Design-Course/blob/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2004/notes.pdf", "Object Composition-Delegation in C++ with Examples - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/object-composition-delegation-in-c-with-examples/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Turn multiplicities into checks on a class roster

A training portal connects courses, learners and certificates. Drawing a line between Course and Learner expresses enrollment, yet it leaves no obvious place for the grade or completion status. Instead model the relationship itself as an enrollment. It carries the learner ID and progress within one offering.

A course offering owns its roster entries. A learner exists independently and may appear in several offerings. A certificate renderer merely reads completed entries during a request. The same system therefore has composition, ordinary association and a temporary dependency. Inheritance would wrongly suggest that an enrollment could stand in for a learner.

State the cardinality precisely. Each offering has zero to two enrollments in this example. Each entry links one learner to that offering. The pair is unique. A learner may participate in several offerings. These constraints determine where to place keys and capacity checks.

```dot
"Offering" -> "Enrollment" [dir=both,arrowtail=diamond,arrowhead=none,label="0..2"]
"Enrollment" -> "Learner" [label="1"]
"Certificate renderer" -> "Offering" [style=dashed,label="query completion"]
```

## Worked example

Learner 7 joins both morning and evening offerings. Finishing the morning class must not complete the evening one. Learner 8 fills the second morning place. A duplicate request from 7 and a new request from 9 should have different outcomes even when the class is full. Check membership before capacity.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <map>
#include <string>
#include <iostream>
#include <cassert>
class Offering {
    struct Enrollment { bool complete = false; };
    std::map<int,Enrollment> roster;
public:
    std::string join(int learner) {
        if (roster.count(learner)) return "already joined";
        if (roster.size()>=2) return "full";
        roster.emplace(learner,Enrollment{});
        return "joined";
    }
    bool finish(int learner) {
        auto it = roster.find(learner);
        if (it==roster.end()) return false;
        it->second.complete = true;
        return true;
    }
    bool eligible(int learner) const {
        auto it = roster.find(learner);
        return it!=roster.end() && it->second.complete;
    }
};
std::string certificate(const Offering& o, int id) {
    return o.eligible(id) ? "ready" : "unavailable";
}
int main() {
    Offering morning, evening;
    morning.join(7); morning.join(8); evening.join(7);
    morning.finish(7);
    std::cout << morning.join(7) << " " << morning.join(9) << "\n";
    std::cout << certificate(morning,7) << " " << certificate(evening,7) << "\n";
    assert(morning.eligible(7) && !evening.eligible(7));
    assert(!morning.finish(9));
}
```

```text
already joined full
ready unavailable
```

## Reading the result

The offering supplies the implicit first half of the key. Map lookup and insertion use logarithmic comparisons as capacity grows. This example assumes validated learner IDs. A database version should enforce a foreign key and unique offering-learner pair. Protect the capacity check against simultaneous last-seat requests. Preserve externally issued certificates independently if they must outlive the offering.

## Interview questions

### Why keep completion off the learner object?

It is a property of one enrollment. A learner-wide flag would collapse distinct course outcomes.

### Why check existing membership first?

A retried successful join deserves a stable answer even if the class filled immediately afterward.

### How would repeat attempts change the identity model?

Add an attempt or offering-instance ID. Historical enrollments should remain distinguishable and the active-attempt rule should be enforced separately.

## Revision

Write each relationship as a sentence with counts and lifetime rules. Turn every uniqueness, capacity and ownership claim into an executable check.
