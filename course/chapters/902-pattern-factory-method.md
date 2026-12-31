{"id": "pattern-factory-method", "p": "lld", "g": "Design patterns", "title": "Factory Method", "level": "Intermediate", "tags": ["Let a subclass choose the product used by a fixed workflow", "Design patterns"], "prerequisites": "Virtual methods, inheritance and ownership", "related": ["lld-dispatch", "ocp"], "sources": {"Coder Army · 9 · Factory patterns": "https://www.youtube.com/watch?v=dMK4TbG29fk", "LLD repository · lecture 9": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2009", "Factory Method": "https://refactoring.guru/design-patterns/factory-method", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Let a subclass choose the product used by a fixed workflow

A reporting system validates a score, renders it and adds a standard report number. The desktop and terminal versions need different renderers. A first attempt copies the full export routine into both programs. The terminal path then forgets to reject a score of 101. The part that should vary is which renderer is created. Validation and labeling must stay the same.

Factory Method puts a creation operation on a creator type. A base workflow calls that operation and consumes the product through a common interface. Concrete creators supply different products by overriding the creation operation. The workflow needs no knowledge of which concrete renderer it received. An ordinary helper containing a switch can also centralize construction. That approach is often called a simple factory. The extension point here is a virtual operation on a creator.

## Follow the two hierarchies

The product hierarchy specifies how to render. The creator hierarchy specifies which product to construct. Solid hollow triangles show generalization and the dashed arrows show creation. Extending the exporter requires both a suitable product and a way to select its creator at the application boundary.

```dot
node [shape=box,style=filled]
{rank=same; creator [label="Report\nexportScore() · make()"]; product [label="Renderer\nrender(score)"]}
creator -> product [style=dashed,arrowhead=vee,label="uses"]
a [label="TextReport"]; b [label="Text"]
a -> creator [arrowhead=empty]; b -> product [arrowhead=empty]
a -> b [style=dashed,arrowhead=vee,label="creates"]
```

## Worked example

Both paths receive 87. Validation accepts the score. TextReport creates Text, which returns 87 points. PercentReport creates Percent, which returns 87%. The base adds the same report prefix. For 101 the function returns invalid before creating either renderer. An expensive formatter would therefore never start for a rejected request.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <memory>
#include <string>
#include <cassert>
using namespace std;
struct Renderer {
    virtual string render(int score) const=0;
    virtual ~Renderer()=default;
};
struct Text : Renderer {
    string render(int n) const override { return to_string(n)+" points"; }
};
struct Percent : Renderer {
    string render(int n) const override { return to_string(n)+"%"; }
};
class Report {
    virtual unique_ptr<Renderer> make() const=0;
public:
    virtual ~Report()=default;
    string exportScore(int n) const {
        if (n<0 || n>100) return "invalid";
        auto renderer=make();
        return "R7 "+renderer->render(n);
    }
};
struct TextReport : Report {
    unique_ptr<Renderer> make() const override { return make_unique<Text>(); }
};
struct PercentReport : Report {
    unique_ptr<Renderer> make() const override { return make_unique<Percent>(); }
};
int main() {
    TextReport text; PercentReport percent;
    const Report* reports[]={&text,&percent};
    for (auto r:reports) cout << r->exportScore(87) << "\n";
    cout << text.exportScore(101) << "\n";
    assert(percent.exportScore(0)=="R7 0%");
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
public class Plan {
    interface Renderer { String render(int n); }
    static final class Text implements Renderer {
        public String render(int n) { return n+" points"; }
    }
    static final class Percent implements Renderer {
        public String render(int n) { return n+"%"; }
    }
    static abstract class Report {
        abstract Renderer make();
        final String exportScore(int n) {
            if (n<0 || n>100) return "invalid";
            return "R7 "+make().render(n);
        }
    }
    static final class TextReport extends Report {
        Renderer make() { return new Text(); }
    }
    static final class PercentReport extends Report {
        Renderer make() { return new Percent(); }
    }
    public static void main(String[] args) {
        Report[] reports={new TextReport(),new PercentReport()};
        for (Report r:reports) System.out.println(r.exportScore(87));
        System.out.println(reports[0].exportScore(101));
        assert reports[1].exportScore(0).equals("R7 0%");
    }
}
```

```text
R7 87 points
R7 87%
invalid
```

## Reading the result

The base owns the workflow. The C++ product has one owner and a virtual destructor. Java makes the export method final to keep the validation sequence intact. The factory contract requires a usable renderer or an explicit construction failure. Returning null would defer the failure into a harder-to-explain location.

Work is proportional to output size plus one creation. Repeated allocation is unnecessary for immutable renderers. A creator could return a shared reference with a documented lifetime, or the caller could inject a formatter directly. Per-call ownership makes concurrent use easier when rendering has mutable temporary buffers.

## Interview questions

### Which method is the factory method?

The overridable make operation. exportScore calls it and then performs the invariant workflow using the product interface.

### Why avoid invoking make from a base constructor?

In C++ dispatch is restricted during construction. In Java the derived override may see uninitialized fields. Delay creation until the concrete creator is ready.

### When would you replace this design with a supplied function?

When the only purpose of each subclass is to return a different product. A callable can preserve the fixed workflow with fewer types, especially when the choice is runtime configuration.

## Revision

Trace the client to the creator, the overridden creation step and the common product interface. Keep validation independent of the product choice.
