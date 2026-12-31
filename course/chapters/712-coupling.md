{"id": "coupling", "p": "lld", "g": "Principles", "title": "Coupling and cohesion", "level": "Intermediate", "tags": ["Find the smallest useful boundary around a timetable", "Principles"], "prerequisites": "Interfaces and value objects", "related": ["srp", "separate-concerns"], "sources": {"Coupling and Cohesion - Software Engineering - GeeksforGeeks": "https://www.geeksforgeeks.org/software-engineering/software-engineering-coupling-and-cohesion/", "Architectural principles - .NET | Microsoft Learn": "https://learn.microsoft.com/en-us/dotnet/architecture/modern-web-apps-azure/architectural-principles"}, "date": "2026-12-31"}

## Find the smallest useful boundary around a timetable

An attendance service needs to determine whether a learner arrived on time. It receives an entire school object, walks through departments, classrooms and schedule rows, then reformats the result for a report. Renaming a classroom field can now break attendance even when the attendance policy did not change.

Coupling describes dependencies between modules. Cohesion describes how closely responsibilities inside a module belong together. They are separate dimensions. A class could have one clear job yet depend on the internals of many other objects. A giant general-purpose utility could depend on very little while containing unrelated operations.

Group the related timing values into an arrival window. Let the timetable supply the window and let the attendance policy classify a timestamp. The window owns validation of its endpoints. A renderer can format the classification independently. Passing a small value reduces knowledge of timetable storage without separating the start and grace period into unrelated calls.

```dot
"Timetable adapter" -> "Validated arrival window"
"Validated arrival window" -> "Attendance policy"
"Arrival minute" -> "Attendance policy" -> "Classification" -> "Report"
```

## Worked example

A lesson starts at minute 540 and admits arrivals through 545. At 539 the learner is early, at 545 still on time, and at 546 late. An invalid window ending at 530 should fail at construction. The attendance policy never needs a database row or a department ID.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <stdexcept>
#include <cassert>
#include <string>
class Window {
    int start, last;
public:
    Window(int a, int b) : start(a), last(b) {
        if (a<0 || b<a || b>=1440) throw std::invalid_argument("window");
    }
    std::string classify(int minute) const {
        if (minute<0 || minute>=1440) throw std::invalid_argument("minute");
        if (minute<start) return "early";
        return minute<=last ? "on time" : "late";
    }
};
int main() {
    Window w(540,545);
    for (int minute : {539,540,545,546}) std::cout << w.classify(minute) << "\n";
    assert(w.classify(545)=="on time" && w.classify(546)=="late");
    try { Window bad(540,530); assert(false); }
    catch (const std::invalid_argument& e) { std::cout << e.what() << "\n"; }
}
```

```text
early
on time
on time
late
window
```

## Reading the result

The two endpoint fields participate in one invariant and one classification. The timetable can change storage independently as long as it supplies consistent values. The sample uses minute offsets within a single day and constant work per arrival. A cross-midnight lesson needs instants or day offsets. A typed classification would improve separation if reports need translation.

## Interview questions

### Is zero coupling a sensible target?

Collaborating modules need shared meaning. Minimize incidental dependencies and preserve explicit contracts for the information they actually exchange.

### How could a small interface still be tightly coupled?

It might expose a vendor-specific data type or require an undocumented call order. Count the assumptions callers must know as well as method names.

### Would a separate class for each comparison improve cohesion?

It would split one small boundary rule among several places. Keep validation and comparisons together when they evolve under the same policy.

## Revision

Find what changes together inside a component and what knowledge crosses its boundary. Preserve shared domain meaning while hiding storage and presentation details.
