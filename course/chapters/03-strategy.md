{"id":"strategy","p":"lld","g":"Design patterns","title":"Strategy · choosing the next revision task","level":"Intermediate","tags":["behavioral","C++17","Java","composition"],"prerequisites":"Interfaces, references and polymorphism","related":["round-robin","rank"],"sources":{"Coder Army · Strategy":"https://www.youtube.com/watch?v=PpKvPrl_gRg","LLD code and notes":"https://github.com/adityatandon15/Low-Level-Design-Course","Refactoring Guru · Strategy":"https://refactoring.guru/design-patterns/strategy"},"date":"2026-12-31"}

## A decision that keeps changing

A student opens Cadence with twelve minutes before class. One study mode should choose the earliest deadline that fits. Another should prioritize the weakest topic. Both must exclude tasks that exceed the remaining time, handle an empty list and leave the original plan intact. Tomorrow a teacher may want a custom priority rule.

The dangerous duplication is easy to miss. Put a loop in each mode and a later bug fix to exclude overlong tasks must land in both loops. Put a mode switch inside one loop and the planner must understand every possible ranking policy. Strategy gives the varying decision a name and a contract, so the caller can choose it independently of the traversal.

## Start with the conditional

Here is the initial decision inside a loop. It works for two modes but silently treats every unknown mode as a request to select the weakest task.

```cpp
// Fragment inside the original planner
bool better = mode == "due"
    ? candidate.due < best.due
    : candidate.mastery < best.mastery;
```

The first improvement is to make the decision explicit. Ask a policy whether the candidate beats the current best. Keep **eligibility** in the planner. A policy cannot select an impossible task because the planner never shows it one.



```dot
Client -> Planner
 Planner -> "Task [0..*]"
 Planner -> "«interface» Priority\nbefore(a, b)"
 {"Earliest" "Weakest"} -> "«interface» Priority\nbefore(a, b)" [style=dashed,arrowhead=empty]
```



The planner is the context. It accepts a policy for the duration of one call. Neither side owns the other. This makes the lifetime relationship simple and allows two simultaneous plans to use different rules without racing to write a shared mode field.

## Worked example

|Task|Minutes|Due day|Mastery out of 100|
|---|---:|---:|---:|
|OS|10|1|80|
|SQL|12|3|30|
|LLD|20|0|10|

Under a budget of twelve, OS initializes the best candidate. Earliest compares day 3 with day 1 and keeps OS. Weakest compares 30 with 80 and selects SQL. LLD never reaches either comparison. Under a budget of nine, neither policy is asked a question because all tasks are ineligible.

## Implementation

Save as `plan.cpp`. Compile with `g++ -std=c++17 plan.cpp -o plan`. A null result represents an empty eligible set. The pointer is borrowed from the caller's vector. Consume it before destroying the vector or reallocating its storage.

```cpp
#include <cassert>
#include <iostream>
#include <string>
#include <vector>

struct Task {
    std::string name;
    int minutes, due, mastery;
};
struct Priority {
    virtual bool before(const Task& a, const Task& b) const = 0;
    virtual ~Priority() = default;
};
struct Earliest final : Priority {
    bool before(const Task& a, const Task& b) const override {
        return a.due < b.due;
    }
};
struct Weakest final : Priority {
    bool before(const Task& a, const Task& b) const override {
        return a.mastery < b.mastery;
    }
};
struct Planner {
    const Task* pick(const std::vector<Task>& tasks, int budget,
                     const Priority& policy) const {
        const Task* best = nullptr;
        for (const auto& t : tasks) {
            if (t.minutes <= 0 || t.minutes > budget) continue;
            if (!best || policy.before(t, *best)) best = &t;
        }
        return best;
    }
};
int main() {
    const std::vector<Task> tasks = {
        {"OS",10,1,80}, {"SQL",12,3,30}, {"LLD",20,0,10}
    };
    Planner planner;
    Earliest early;
    Weakest weak;
    auto a = planner.pick(tasks, 12, early);
    auto b = planner.pick(tasks, 12, weak);
    assert(a == &tasks[0] && b == &tasks[1]);
    assert(!planner.pick(tasks, 9, weak));
    assert(!planner.pick({}, 12, early));
    assert(planner.pick(tasks, 20, early) == &tasks[2]);
    std::cout << a->name << " " << b->name << std::endl;
}
```

### Java equivalent

Save as `Plan.java` and run `javac Plan.java` followed by `java -ea Plan` with JDK 17. Java's Comparator already represents an ordering strategy. A negative comparison means the candidate should come first.

```java
import java.util.*;

public class Plan {
    record Task(String name, int minutes, int due, int mastery) {}
    static Optional<Task> pick(List<Task> tasks, int budget,
                               Comparator<Task> policy) {
        Task best = null;
        for (Task task : tasks) {
            if (task.minutes() <= 0 || task.minutes() > budget) continue;
            if (best == null || policy.compare(task, best) < 0) best = task;
        }
        return Optional.ofNullable(best);
    }
    public static void main(String[] args) {
        var tasks = List.of(new Task("OS",10,1,80),
                            new Task("SQL",12,3,30),
                            new Task("LLD",20,0,10));
        var early = Comparator.comparingInt(Task::due);
        var weak = Comparator.comparingInt(Task::mastery);
        assert pick(tasks,9,weak).isEmpty();
        assert pick(tasks,20,early).orElseThrow().name().equals("LLD");
        System.out.println(pick(tasks,12,early).orElseThrow().name()
            + " " + pick(tasks,12,weak).orElseThrow().name());
    }
}
```

Both programs print the same result.

```text
OS SQL
```

## Correctness and cost

After each iteration, best is either absent or the highest-priority eligible task seen so far. Skipping a task preserves that invariant. Replacing best only on a strict improvement preserves the first input among equals. A comparator based on a fresh random draw per comparison breaks the ordering assumption. If variation is desired, sample stable scores once per planning session.

For n tasks and constant-time comparisons, the scan takes O(n) time with O(1) extra space. Sorting the entire list to extract one winner costs O(n log n) in a typical comparison sort. For an expensive remote priority signal, fetch the scores in bulk before the scan. Otherwise a seemingly linear loop hides one network round trip per candidate.

## Choosing the boundary

|Approach|Useful when|Cost|
|---|---|---|
|Conditional|Two stable rules live together|Planner knows each rule|
|Callable|Rules are small pure functions|Dependencies may be hidden in captures|
|Strategy object|Rules hold configuration or collaborators|More types and wiring|
|State pattern|Behavior changes after lifecycle events|Transition rules need an owner|

## Interview questions

### Does Strategy eliminate every switch?

No. A factory or UI can map a preference to a policy. Moving that mapping outside the planner lets the core selection algorithm accept a new policy without edits.

### Why pass a const reference?

It permits dynamic dispatch without copying a concrete policy into a base object. The caller retains ownership. If a planner stores the policy after the call, document the lifetime or use explicit ownership instead.

### How would you add a tie breaker?

Compare the due day first, then mastery only on equality. In Java chain `thenComparingInt(Task::mastery)`. Check equality and transitivity in policy tests. Keep the planner tests focused on eligibility and empty inputs.

## Revision

Identify the changing decision. Give it a narrow contract, supply it from the caller and keep shared invariants in the context. For one small rule, a callable can be the entire strategy.
