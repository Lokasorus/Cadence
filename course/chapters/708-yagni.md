{"id": "yagni", "p": "lld", "g": "Principles", "title": "YAGNI", "level": "Intermediate", "tags": ["Defer a feature without closing the path to it", "Principles"], "prerequisites": "Requirements and public contracts", "related": ["kiss", "engineering"], "sources": {"Yagni": "https://martinfowler.com/bliki/Yagni.html", "KISS Principle in Software Development - GeeksforGeeks": "https://www.geeksforgeeks.org/software-engineering/kiss-principle-in-software-development/"}, "date": "2026-12-31"}

## Defer a feature without closing the path to it

A student requests a daily streak for one local calendar. A proposed design introduces monthly streaks, team challenges, achievement plugins and a generic calendar language. Each speculative option adds configuration, states, test cases and migration commitments. The current request still has a concrete edge case nobody has resolved. What does a missing day mean?

YAGNI asks whether a proposed capability has a current use. Deferring a hypothetical feature is different from ignoring today's correctness, data integrity, performance needs or maintainability. Preserve the information needed to explain the result. Keep the current policy small enough to replace if requirements change.

Define the streak here as consecutive active calendar days ending on a supplied day. The caller converts timestamps to an agreed local day number first. Multiple events on one day contribute once. A missing ending day yields zero. Future events are irrelevant. A different product might preserve yesterday's streak until today ends, which would be a deliberate change of policy.

```dot
"Event day numbers" -> "Unique active days"
"Unique active days" -> "Check ending day"
"Check ending day" -> "Count and move back" [label="active"]
"Count and move back" -> "Check ending day"
"Check ending day" -> "Return count" [label="missing"]
```

## Worked example

Active day numbers are 4, 6, 7, 7, 8 and 11. Ending at 8 finds 8, 7 and 6, then stops at missing day 5. Ending at 9 yields zero. Adding an entry for day 5 connects the run back to 4. A stored count alone could not easily explain this backfill.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <set>
#include <cassert>
#include <iostream>
#include <stdexcept>
int streak(const std::set<int>& days, int end) {
    if (end<0) throw std::invalid_argument("day");
    int total = 0;
    for (int d=end; d>=0 && days.count(d); --d) ++total;
    return total;
}
int main() {
    std::set<int> days{4,6,7,7,8,11};
    std::cout << streak(days,8) << " " << streak(days,9) << "\n";
    assert(streak(days,8)==3 && streak(days,9)==0);
    days.insert(5);
    std::cout << streak(days,8) << "\n";
    assert(streak(days,8)==5 && streak({},8)==0);
}
```

```text
3 0
5
```

## Reading the result

The caller supplies a set so event ingestion and the streak policy stay independent. With n active dates and a run of length k the lookup loop takes O((k+1) log(n+1)) time on a tree. The exercise assumes ordinary calendar ranges. Keep the calendar conversion and privacy retention policy explicit. Do not collect unnecessary raw personal information just in case a future feature needs it.

## Interview questions

### Why keep day history instead of only a counter?

Recomputing after an offline edit is a current requirement in this scenario. Historical day entries support that behavior directly.

### Does YAGNI forbid interfaces?

No. An interface can solve a present substitution, testing or integration problem. A speculative collection of extension points needs a stronger reason.

### When is a future issue worth working on now?

When a current choice would create a costly irreversible constraint, such as losing required source data during a migration. Address that risk narrowly and document the evidence.

## Revision

Build the smallest current behavior including its edge cases. Preserve necessary information and defer unrelated features until their costs are justified.
