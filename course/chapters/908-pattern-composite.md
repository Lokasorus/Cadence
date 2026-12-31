{"id": "pattern-composite", "p": "lld", "g": "Design patterns", "title": "Composite", "level": "Intermediate", "tags": ["Calculate study time through a tree of plans", "Design patterns"], "prerequisites": "Recursion and ownership", "related": ["lld-composition", "lld-memory"], "sources": {"Coder Army · 19 · Composite": "https://www.youtube.com/watch?v=xaaiMGmyDJk", "LLD repository · lecture 19": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2019", "Composite": "https://refactoring.guru/design-patterns/composite"}, "date": "2026-12-31"}

## Calculate study time through a tree of plans

A learner schedules a 10-minute quiz and a folder containing two practice sessions. A reporting function first checks whether each item is a task or a folder. A second screen repeats the same test to estimate remaining time. Every new item type requires another branch in every traversal.

Composite gives a leaf and a group one interface for a meaningful operation. A task knows its own minutes. A folder sums the minutes of its immediate children, relying on each child to handle its own structure. This is a recursive definition. For an empty folder the sum is zero. The client can ask for the duration of any subtree without knowing its depth.

Place add only on the folder type. A uniform operation for reading time is useful, while asking a task to accept children would introduce an unsupported method. Choose ownership too. Here the logical structure is a tree. A shared task appearing in two plans would otherwise raise the question of counting an occurrence or a distinct task.

```dot
"Day · 45" -> {"Quiz · 10" "Practice · 35"} [dir=both,arrowtail=diamond,arrowhead=none]
"Practice · 35" -> {"SQL · 15" "OS · 20"} [dir=both,arrowtail=diamond,arrowhead=none]
```

## Worked example

Starting at Day, the first child returns 10. The second child is Practice. It recursively asks its two tasks for 15 and 20 and returns 35. Day returns 45. A second query on an empty folder returns zero. The arithmetic assumes consecutive work. Parallel sessions would need a different aggregation rule.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <vector>
#include <memory>
#include <stdexcept>
#include <cassert>
#include <utility>
using namespace std;
struct Item {
    virtual long long minutes() const=0;
    virtual ~Item()=default;
};
class Task : public Item {
    int n;
public:
    explicit Task(int m):n(m) { if(m<0) throw invalid_argument("time"); }
    long long minutes() const override { return n; }
};
class Folder : public Item {
    vector<unique_ptr<Item>> children;
public:
    void add(unique_ptr<Item> p) {
        if(!p) throw invalid_argument("child");
        children.push_back(move(p));
    }
    long long minutes() const override {
        long long total=0;
        for(const auto& child:children) total+=child->minutes();
        return total;
    }
};
int main() {
    Folder day;
    assert(day.minutes()==0);
    auto practice=make_unique<Folder>();
    practice->add(make_unique<Task>(15));
    practice->add(make_unique<Task>(20));
    cout << practice->minutes() << "\n";
    day.add(make_unique<Task>(10)); day.add(move(practice));
    cout << day.minutes() << "\n";
    assert(!practice && day.minutes()==45);
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.List;
public class Plan {
    interface Item { long minutes(); }
    record Task(int n) implements Item {
        Task { if(n<0) throw new IllegalArgumentException(); }
        public long minutes(){ return n; }
    }
    record Folder(List<Item> children) implements Item {
        Folder { children=List.copyOf(children); }
        public long minutes(){
            long total=0;
            for(Item item:children) total=Math.addExact(total,item.minutes());
            return total;
        }
    }
    public static void main(String[] args) {
        var practice=new Folder(List.of(new Task(15),new Task(20)));
        var day=new Folder(List.of(new Task(10),practice));
        System.out.println(practice.minutes());
        System.out.println(day.minutes());
        assert new Folder(List.of()).minutes()==0 && day.minutes()==45;
    }
}
```

```text
35
45
```

## Reading the result

The C++ implementation transfers exclusive ownership. The Java implementation freezes each child list and can reuse immutable subtrees. In that version a shared subtree contributes once per occurrence. Both visit every occurrence in O(n) time and use O(height) call stack. The C++ sum assumes bounded totals. For arbitrary imported values check for overflow.

For deep or untrusted input impose a depth limit and validate the structure. An explicit stack avoids recursion limits. A mutable graph needs a cycle check. Cached totals can make repeated reads cheap, but every edit must invalidate affected ancestors. Immutable snapshots simplify consistent concurrent reads.

## Interview questions

### Why give both a leaf and a group a minutes operation?

Both have a meaningful answer. The caller benefits from uniform access without being forced to know the recursive structure.

### How do you avoid counting a shared task twice?

If the business rule counts unique tasks, traverse with a set of stable task IDs. That changes the meaning of summing child totals and makes independent subtree sums insufficient.

### Can the design handle an arbitrary directed graph?

Only after defining cycles, sharing and duplicate paths. A naive recursive Composite assumes termination and may revisit the same node many times in a graph.

## Revision

Specify the leaf operation, the group's combining rule, the empty case and the ownership model. Analyze work in terms of visited occurrences and stack depth.
