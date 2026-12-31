{"id": "lld-poly", "p": "lld", "g": "Object model", "title": "Static and dynamic polymorphism", "level": "Intermediate", "tags": ["Choosing when to bind a ranking rule", "Object model"], "prerequisites": "Templates and virtual functions", "related": ["polymorphism", "lld-dispatch"], "sources": {"Coder Army · LLD lecture 3": "https://www.youtube.com/watch?v=KGOEK0-XBIg", "LLD lecture 3 · repository notes": "https://github.com/adityatandon15/Low-Level-Design-Course/blob/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2003/notes.pdf", "Templates in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/templates-cpp/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Choosing when to bind a ranking rule

A revision queue has two modes. One chooses the task due soonest. Another chooses the shortest task. A first attempt duplicates the traversal in two classes. A later change to skip completed tasks lands in only one copy. Extract the invariant traversal and make the changing comparison a small policy.

When the policy type is known during compilation, a function template can accept any callable satisfying the comparison contract. The compiler can specialize the loop. When a user chooses from a runtime list of heterogeneous rules, a virtual interface can offer one common type. Both approaches can share a single loop by adapting the virtual call to a callable.

A strict comparison preserves the first input on a tie. Document that behavior. Sorting all tasks to select one wastes work and may reorder the caller's collection. The result is an index into the original collection, valid only while its order remains stable.

```dot
"Fixed caller" -> "Template scan" [label="callable"]
"Menu choice" -> "Rule reference" -> "Adapter lambda" -> "Template scan"
"Template scan" -> "Index of best open task"
```

## Worked example

Task 0 is complete. Tasks 1 and 2 have deadlines 5 and 8 and durations 20 and 7. The deadline rule selects index 1 while the duration rule selects index 2. Another seven-minute task later in the list must not replace the first seven-minute choice.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <vector>
#include <iostream>
#include <cassert>
struct Task { int due, minutes; bool done; };
using Tasks = std::vector<Task>;
template<class Before>
std::size_t selectTask(const Tasks& tasks, Before before) {
    std::size_t best = tasks.size();
    for (std::size_t i=0; i<tasks.size(); ++i) {
        if (tasks[i].done) continue;
        if (best==tasks.size() || before(tasks[i], tasks[best])) best=i;
    }
    return best;
}
struct Rule {
    virtual bool better(const Task&, const Task&) const = 0;
    virtual ~Rule() = default;
};
struct Short : Rule {
    bool better(const Task& a, const Task& b) const override {
        return a.minutes < b.minutes;
    }
};
std::size_t choose(const Tasks& t, const Rule& r) {
    return selectTask(t, [&](const Task& a,const Task& b){return r.better(a,b);});
}
int main() {
    Tasks tasks{{1,1,true},{5,20,false},{8,7,false},{9,7,false}};
    auto early = [](const Task& a,const Task& b){return a.due < b.due;};
    auto x = selectTask(tasks,early), y = choose(tasks,Short{});
    std::cout << x << " " << y << "\n";
    assert(x==1 && y==2);
    assert(choose({},Short{})==0);
}
```

```text
1 2
```

## Reading the result

The size sentinel represents no eligible task. Short-circuit evaluation avoids indexing the sentinel. Both paths perform O(n) traversal with constant auxiliary space, assuming lightweight policies. The virtual path may add an indirect call per comparison. If a mode changes only between scans, another option is selecting the templated function once outside the loop. Avoid concurrent mutation during selection.

## Interview questions

### Does a template prevent all runtime dispatch?

No. A template can call a virtual method through an argument, as the adapter does here.

### Why choose the earliest equal candidate?

A stable input-order rule is predictable. If the container order is unstable, use an explicit secondary key such as the task ID.

### How would you add a five-minute eligibility limit?

Keep the rule separate from ordering. Filter candidates in the shared traversal so every ranking mode respects the same constraint.

## Revision

Separate eligibility, ordering and traversal. Bind a fixed policy at compile time or adapt a runtime policy without duplicating the search.
