{"id": "lld-objects", "p": "lld", "g": "Object model", "title": "Classes and objects", "level": "Beginner", "tags": ["Separate a scheduled session from its template", "Object model"], "prerequisites": "Class syntax and constructors", "related": ["pillars", "lld-access"], "sources": {"Coder Army · LLD lecture 2": "https://www.youtube.com/watch?v=QbGoqAgP_zg", "LLD lecture 2 · repository notes": "https://github.com/adityatandon15/Low-Level-Design-Course/blob/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2002/Notes.pdf", "C++ Classes and Objects - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/c-classes-and-objects/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Separate a scheduled session from its template

A study planner starts with a single mutable record called Focus. The user schedules two copies of the same 25-minute routine. Completing the morning session marks the evening one complete too. The failure reveals a modeling mistake. A reusable description and a particular execution have different identities and lifetimes.

A class defines the operations and state allowed for its instances. A routine is a value here. Two equal durations are interchangeable. A session is an entity. It needs a stable ID through rescheduling and progress updates, and two sessions can have the same plan without being interchangeable. A session stores a snapshot of its goal so editing tomorrow's routine cannot rewrite yesterday's history.

Decide which object owns each rule. Routine validates the planned duration. Session records elapsed minutes and rejects invalid increments. An external scheduler must assign unique IDs across its collection. A constructor alone cannot establish uniqueness across independent objects.

```dot
"Routine · 25 minutes" -> {"Session 7 · morning" "Session 8 · evening"} [label="snapshot"]
"Session 7 · morning" -> "25 credited · done"
"Session 8 · evening" -> "0 credited · open"
```

## Worked example

Create sessions 7 and 8 from a 25-minute value. Credit 10 minutes to 7. An attempted 16 would overshoot by one, so reject it without changing either session. Credit 15 to finish 7. Editing the reusable duration to 30 should apply only to future sessions.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <cassert>
#include <iostream>
#include <stdexcept>
class Routine {
    int minutes;
public:
    explicit Routine(int n) : minutes(n) {
        if (n <= 0) throw std::invalid_argument("duration");
    }
    int goal() const { return minutes; }
};
class Session {
    const int id;
    const Routine plan;
    int elapsed = 0;
public:
    Session(int key, Routine value) : id(key), plan(value) {}
    Session(const Session&) = delete;
    bool credit(int n) {
        if (n <= 0 || n > remaining()) return false;
        elapsed += n;
        return true;
    }
    int remaining() const { return plan.goal() - elapsed; }
    void report() const { std::cout << id << " " << remaining() << "\n"; }
};
int main() {
    Routine plan(25);
    Session a(7,plan), b(8,plan);
    plan = Routine(30);
    bool first = a.credit(10), rejected = a.credit(16);
    assert(first && !rejected && a.remaining()==15);
    bool last = a.credit(15);
    assert(last && a.remaining()==0 && b.remaining()==25);
    a.report();
    b.report();
}
```

```text
7 0
8 25
```

## Reading the result

The session disables copying to avoid accidentally duplicating its identity. Passing a routine by value is cheap and intentional. Each update takes constant work. The bound is checked before addition so an enormous positive input cannot overflow an otherwise valid counter. Persistence should store ID, captured goal and progress together. Concurrent updates need a version check to prevent simultaneous clients from spending the same remaining time.

## A second case · Classes, objects and identity

A class specifies how instances are created, what data they retain and which operations are allowed. An entity is tracked by an identity that persists through state changes. A value object describes a fact, so two independently constructed values with equal contents can be interchangeable.

Seven orders go to one apartment. Each order has its own ID and delivery status. All seven can share one immutable address value. Redirecting order three creates a replacement address for that order, leaving the other six destinations unchanged.

Comparing orders by address would merge unrelated purchases. Decide what equality means before using objects as keys in a set or map.

## Interview questions

### Why not store a pointer to the editable routine?

A later change would alter the meaning of previous sessions. Use a versioned reference instead if historical templates are large and immutable.

### Which operations belong on the scheduler?

Choosing a time, checking conflicts and assigning unique identifiers involve multiple sessions. An individual session lacks that wider context.

### How would you support splitting one session?

Allocate distinct child IDs, preserve the parent's audit record and ensure the sum of child goals equals the uncredited balance in one atomic operation.

## Revision

Choose entity identity and value equality separately. Put local invariants on the object and cross-object constraints on the collection boundary.
