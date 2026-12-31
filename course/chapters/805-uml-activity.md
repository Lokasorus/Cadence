{"id": "uml-activity", "p": "lld", "g": "UML", "title": "Activity", "level": "Intermediate", "tags": ["Follow a returned book through two independent checks", "UML"], "prerequisites": "Branch conditions and concurrent work", "related": ["uml-use-case", "parallelism"], "sources": {"About the Unified Modeling Language Specification Version 2.5.1": "https://www.omg.org/spec/UML/2.5.1/", "Unified Modeling Language (UML) Diagrams - GeeksforGeeks": "https://www.geeksforgeeks.org/system-design/unified-modeling-language-uml-introduction/"}, "date": "2026-12-31"}

## Follow a returned book through two independent checks

When a copy comes back, the desk closes the borrower's loan and an attendant inspects the book. Should the copy immediately appear in search as available? Only after both actions finish and the inspection is clear. A simple decision tree can describe the result but it can conceal that two activities may proceed independently.

An activity diagram models how control or data moves between actions. A solid initial circle begins the flow. A rounded rectangle represents work. A decision routes a token along an eligible guarded edge. A merge combines alternate paths without waiting for both. A fork creates concurrent flows and a join with its default rule waits for all incoming flows. The thick bars in the figure represent the fork and join.

## Why a join belongs here

A clean inspection alone is insufficient if the loan still appears active. Closing a loan alone is insufficient if a page is missing. Each path must signal a terminal outcome, including an exception requiring review. If a failed branch silently stops, the join may wait indefinitely. The activity final at the bottom ends this activity instance.

```dot
graph [ranksep=0.32]
start [shape=circle,style=filled,width=.18,fixedsize=true,label="",fillcolor="#493683"]
fork [shape=rect,style=filled,width=2.7,height=.06,fixedsize=true,label="",fillcolor="#493683"]
join [shape=rect,style=filled,width=2.7,height=.06,fixedsize=true,label="",fillcolor="#493683"]
choice [shape=diamond,label="Both clear?",margin=.04]
finish [shape=doublecircle,width=.17,fixedsize=true,label="",style=filled,fillcolor="#493683"]
start -> "Scan return" -> fork
fork -> {"Close loan" "Inspect pages"} -> join
join -> choice
choice -> "Shelve" [label="[yes]"]
choice -> "Hold for review" [label="[else]"]
{"Shelve" "Hold for review"} -> finish
```

## Worked example

Suppose closing takes 4 seconds and inspection 12. Serial execution requires 16 seconds. If both start together and there is no contention, the join is ready after 12. A one-second shelving decision then finishes at 13. This is a critical-path calculation. It makes no guarantee that two workers will always be available.

Now reverse the order in which results arrive. The final decision must remain identical. A duplicate inspection event must never stand in for an absent closure event. Model each incoming edge separately instead of counting arbitrary completions.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <cassert>
#include <iostream>
#include <string>
#include <stdexcept>
enum class Job { Close, Inspect };
enum class Status { Pending, Good, Review };
class Return {
    Status loan=Status::Pending, pages=Status::Pending;
public:
    void report(Job job, bool ok) {
        auto& slot=job==Job::Close ? loan : pages;
        auto incoming=ok ? Status::Good : Status::Review;
        if (slot!=Status::Pending && slot!=incoming)
            throw std::logic_error("contradictory evidence");
        slot=incoming;
    }
    std::string decision() const {
        if (loan==Status::Pending || pages==Status::Pending) return "wait";
        return loan==Status::Good && pages==Status::Good ? "shelve" : "review";
    }
};
int main() {
    Return a,b;
    a.report(Job::Inspect,true);
    a.report(Job::Inspect,true);
    std::cout << a.decision() << "\n";
    assert(a.decision()=="wait");
    a.report(Job::Close,true);
    b.report(Job::Close,true);
    b.report(Job::Inspect,false);
    std::cout << a.decision() << " " << b.decision() << "\n";
    assert(a.decision()=="shelve" && b.decision()=="review");
}
```

```text
wait
shelve review
```

## Reading the result

Two slots implement a join for a single return ID. The program accepts serialized event arrivals, so the order of reports can vary without relying on thread scheduling. It is not thread-safe. Concurrent reporters need a lock or conditional storage update. Keep an operation ID so a delayed report for an older borrowing cycle cannot satisfy a new join.

Each report and decision costs constant time. For k independent branches, a bitmap or keyed set can track completion. A separate counter of newly completed branches avoids rescanning the entire set. Define a timeout and resolution procedure when a report never arrives.

## Interview questions

### Why not put a merge after the two actions?

A merge permits a token from either alternative to proceed. It could authorize shelving after just one branch completed.

### Must a fork create operating system threads?

It describes independent flows. A queue, event loop or several staff members can realize them, even if some actions end up running sequentially.

### How do you prevent two shelf assignments after duplicate events?

Record the transition from pending to a final disposition exactly once for the return ID. Publish the assignment through a durable, deduplicated action rather than doing it on every status query.

## Revision

Trace tokens, label guards and distinguish alternate paths from concurrent obligations. Give every required branch an observable outcome.
