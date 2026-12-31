{"id": "pattern-abstract-factory", "p": "lld", "g": "Design patterns", "title": "Abstract Factory", "level": "Intermediate", "tags": ["Keep a family of report parts compatible", "Design patterns"], "prerequisites": "Interfaces and composition", "related": ["pattern-factory-method", "lld-contracts"], "sources": {"Coder Army · 9 · Factory patterns": "https://www.youtube.com/watch?v=dMK4TbG29fk", "LLD repository · lecture 9": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2009", "Abstract Factory": "https://refactoring.guru/design-patterns/abstract-factory"}, "date": "2026-12-31"}

## Keep a family of report parts compatible

A writer exports both a heading and a row. A Markdown heading followed by an HTML table row is not a coherent document. Letting the caller choose those parts independently permits four combinations for two formats when only two make sense. Adding a footer would multiply the invalid choices.

An Abstract Factory exposes creation methods for several related product roles. One concrete factory supplies a coordinated family. The writer receives one factory for the entire operation and asks it for each part. This fixes the format selection at a single boundary. Factory Method focuses on a creation step in a workflow. Abstract Factory groups related choices behind one collaborator. A concrete factory can itself use factory methods.

The example exports simplified plain and Markdown summaries. Both must use the same convention for a heading and a completed task. A new family can implement both roles without touching the client. Adding an entirely new role such as a footer requires every factory to answer an additional question.

```dot
node [shape=box,style=filled]
writer [label="Summary writer"]
factory [label="Family\nheading() · row()"]
writer -> factory [style=dashed,arrowhead=vee]
factory -> {plain md} [dir=back,arrowtail=empty]
plain [label="Plain family"];md [label="Markdown family"]
plain -> "Title + status line" [style=dashed,label="creates"]
md -> "Heading + checklist" [style=dashed,label="creates"]
```

## Worked example

Input is the title Week and the completed task Read. Plain output contains Week followed by Done Read. Markdown starts a heading with a hash and uses a checked task marker. The sample uses a pair of functions as its two product interfaces. The writer never selects a specific family internally. Tests check the entire pair so a mixed implementation cannot pass merely by supplying a correct heading.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <cassert>
#include <functional>
#include <iostream>
#include <string>
using namespace std;
using Heading=function<string(string)>;
using Row=function<string(string,bool)>;
struct Family {
    virtual Heading heading() const=0;
    virtual Row row() const=0;
    virtual ~Family()=default;
};
struct Plain : Family {
    Heading heading() const override { return [](string s){return s;}; }
    Row row() const override {
        return [](string s,bool ok){return (ok?"Done ":"Open ")+s;};
    }
};
struct Markdown : Family {
    Heading heading() const override { return [](string s){return "# "+s;}; }
    Row row() const override {
        return [](string s,bool ok){return (ok?"- [x] ":"- [ ] ")+s;};
    }
};
string writeReport(const Family& f) {
    auto title=f.heading(); auto item=f.row();
    return title("Week")+"\n"+item("Read",true);
}
int main() {
    auto a=writeReport(Plain{}), b=writeReport(Markdown{});
    cout << a << "\n" << b << "\n";
    assert(a=="Week\nDone Read" && b=="# Week\n- [x] Read");
    assert(Markdown{}.row()("Test",false)=="- [ ] Test");
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
public class Plan {
    interface Heading { String text(String s); }
    interface Row { String text(String s,boolean done); }
    interface Family { Heading heading(); Row row(); }
    static class Plain implements Family {
        public Heading heading() { return s->s; }
        public Row row() { return (s,b)->(b?"Done ":"Open ")+s; }
    }
    static class Markdown implements Family {
        public Heading heading() { return s->"# "+s; }
        public Row row() { return (s,b)->(b?"- [x] ":"- [ ] ")+s; }
    }
    static String writeReport(Family f) {
        return f.heading().text("Week")+"\n"+f.row().text("Read",true);
    }
    public static void main(String[] args) {
        String a=writeReport(new Plain()), b=writeReport(new Markdown());
        System.out.println(a+"\n"+b);
        assert a.equals("Week\nDone Read") && b.equals("# Week\n- [x] Read");
    }
}
```

```text
Week
Done Read
# Week
- [x] Read
```

## Reading the result

The factories return stateless functions, so callers can build reports independently. Copying and assembling strings costs O(output length) time and space for this fixed number of parts. A larger report could create both products once and stream many rows. The strings are controlled literals. A real Markdown exporter must escape text according to its output context.

The interface makes correct assembly convenient but cannot prevent a faulty factory from returning the wrong product. Keep raw product assembly private, add family-level contract tests and consider parameterized types if a cross-family mismatch must fail during compilation. Avoid a mutable global current format while a report is being generated.

## Interview questions

### Why not pass two separate formatter objects?

That is adequate when the caller deliberately mixes styles. Here the requirement is that the choice be coordinated across components, so one factory is a clearer unit of configuration.

### Which change is costly for this pattern?

Adding a new product role. The abstract interface and every concrete family must supply it. Adding a family with the existing roles is comparatively local.

### How would you let users switch themes while rendering continues?

Capture one immutable factory for each report. Later choices affect new reports. Re-reading a shared setting for each part risks mixing families.

## Revision

List product roles down one axis and compatible families across the other. Choose a family once and test the resulting combination as a whole.
