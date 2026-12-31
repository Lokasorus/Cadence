{"id": "pattern-template", "p": "lld", "g": "Design patterns", "title": "Template Method", "level": "Intermediate", "tags": ["Keep the import sequence fixed across file formats", "Design patterns"], "prerequisites": "Virtual calls and inheritance", "related": ["abstract-classes", "pattern-factory-method"], "sources": {"Coder Army · 20 · Template Method": "https://www.youtube.com/watch?v=8-vE_bmEt18", "LLD repository · lecture 20": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2020", "Template Method": "https://refactoring.guru/design-patterns/template-method"}, "date": "2026-12-31"}

## Keep the import sequence fixed across file formats

A teacher imports scores from two sources. One stores whole points and another stores a score out of ten. The first parser validates the complete batch before replacing the gradebook. The second writes each score immediately, so an error on the last row leaves a partial import. The formats differ but the failure guarantee should be identical.

Template Method defines an algorithm in a base class and leaves selected steps to subclasses. A public operation fixes the order of parsing, checking and committing. A required primitive operation interprets a format. An optional hook can supply default behavior, such as skipping a recognized header, if its contract is clear. The base class remains responsible for deciding when a hook runs.

Choose the boundary carefully. If a hook has direct access to the live gradebook it can bypass the guarantee. Give it only a row and ask for a normalized score. Build a candidate in a separate collection and publish only after every row is valid. A caller supplying one conversion function is an alternative when the base class would otherwise have little to do.

```dot
"Import batch" -> "Private format step"
"Private format step" -> {"Whole points" "Out of ten"} [style=dashed]
{"Whole points" "Out of ten"} -> "Validate normalized value"
"Validate normalized value" -> "Append to candidate" [label="valid"]
"Append to candidate" -> "Private format step" [label="another row"]
"Append to candidate" -> "Commit batch" [label="last row"]
"Validate normalized value" -> "Keep old grades" [label="invalid"]
```

## Worked example

Start with one old score of 80. Import [7,9] through the ten-point converter. The candidate becomes [70,90] and replaces the old list. The next input [8,11] fails after a valid first row. The target must still be [70,90]. Finally the whole-point source supplies 62, which needs no scaling.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <cassert>
#include <iostream>
#include <vector>
using Scores=std::vector<int>;
class Import {
    virtual int points(int raw) const=0;
public:
    virtual ~Import()=default;
    bool run(const Scores& input,Scores& target) const {
        if(input.empty()) return false;
        Scores candidate;
        for(int x:input){
            int n=points(x);
            if(n<0 || n>100) return false;
            candidate.push_back(n);
        }
        candidate.swap(target);
        return true;
    }
};
struct Whole : Import { int points(int x) const override { return x; } };
struct Tenths : Import {
    int points(int x) const override { return x<0 || x>10 ? -1 : x*10; }
};
int main(){
    Scores grades{80};
    Tenths t;
    bool a=t.run({7,9},grades), b=t.run({8,11},grades);
    assert(a && !b && grades==Scores({70,90}));
    std::cout << grades[0] << " " << grades[1] << "\n";
    Whole{}.run({62},grades);
    std::cout << grades.front() << "\n";
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.*;
public class Plan {
    static abstract class Import {
        abstract int points(int raw);
        final List<Integer> run(List<Integer> input,List<Integer> previous){
            if(input.isEmpty()) return previous;
            var next=new ArrayList<Integer>();
            for(int x:input){
                int n=points(x);
                if(n<0 || n>100) return previous;
                next.add(n);
            }
            return List.copyOf(next);
        }
    }
    static class Tenths extends Import {
        int points(int x){ return x<0 || x>10 ? -1 : x*10; }
    }
    static class Whole extends Import { int points(int x){ return x; } }
    public static void main(String[] args){
        var t=new Tenths();
        var grades=t.run(List.of(7,9),List.of(80));
        var after=t.run(List.of(8,11),grades);
        assert after==grades && grades.equals(List.of(70,90));
        System.out.println(after.get(0)+" "+after.get(1));
        System.out.println(new Whole().run(List.of(62),grades).get(0));
    }
}
```

```text
70 90
62
```

## Reading the result

C++ swaps the candidate into an existing collection. Java returns a replacement immutable list or the previous reference. A production Java API should also return the rejection reason explicitly. Both scan n scores in O(n) time and buffer O(n) values. The converter checks bounds before multiplication. This avoids an invalid large integer wrapping into an apparently valid grade.

The examples assume a single importer and an in-memory gradebook. For a large shared database stage rows under a batch ID and publish a validated version atomically. Stream validation when the entire candidate would exceed memory. A second writer must not overwrite a newer published version unknowingly.

## Interview questions

### Why is run nonvirtual in C++ and final in Java?

The policy promises the same order of work for every format. Restricting overrides makes the format hook the intended point of variation.

### What makes a hook different from a mandatory primitive operation?

A hook can have a useful default, including doing nothing. A mandatory operation must be supplied before the workflow can run.

### When would Strategy be a better fit?

If conversion and validation need to vary independently or switch at runtime, inject those policies into one workflow instead of building a subclass for each combination.

## Revision

Keep ordering and commit rules in the template. Give each varying step the smallest input needed and test failure after a partially built candidate.
