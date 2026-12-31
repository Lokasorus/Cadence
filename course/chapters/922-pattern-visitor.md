{"id": "pattern-visitor", "p": "lld", "g": "Design patterns", "title": "Visitor", "level": "Advanced", "tags": ["Add new operations to a stable document model", "Design patterns"], "prerequisites": "Overloads and virtual dispatch", "related": ["lld-overrides", "pattern-composite"], "sources": {"Coder Army · 38 · Visitor": "https://www.youtube.com/watch?v=DnmsxnlCyl0", "LLD repository · lecture 38": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2038", "Visitor": "https://refactoring.guru/design-patterns/visitor"}, "date": "2026-12-31"}

## Add new operations to a stable document model

A note contains paragraphs and diagrams. A reading-time estimator cares about word counts and visual inspection time. An accessibility audit cares about missing descriptions. A third feature may export a summary. Placing every operation on every element type forces the editor's domain classes to depend on unrelated reporting policies.

Visitor moves one operation into a separate object with one overload per supported element type. Each element exposes accept. A paragraph's accept calls visit with a paragraph argument. A figure's accept passes a figure. The visitor interface makes the set of supported elements explicit. A new operation implements that interface without editing the elements.

## Trace the two decisions

A caller has an Element reference, so the first virtual dispatch chooses the concrete accept implementation. Inside that implementation the compiler knows the concrete type of the current element and resolves the matching visit overload. A second virtual dispatch then selects the operation on the actual visitor. This arrangement is often called double dispatch. Calling an overloaded helper with only the original base reference would lose the element-specific overload selection.

```dot
"Element reference" -> "Figure.accept" [label="runtime element"]
"Figure.accept" -> "Visitor.visit(Figure)" [label="typed argument"]
"Visitor.visit(Figure)" -> {"Time · add 20 seconds" "Audit · check description"} [label="runtime visitor"]
```

## Worked example

For this hypothetical reading model allow one second per three words, rounding each paragraph up, and 20 seconds per figure. A seven-word paragraph contributes 3 seconds. Two figures contribute 40, giving 43. Exactly one figure lacks a description, so the audit reports one problem. The estimates illustrate dispatch and are not measured study times.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <cassert>
struct Paragraph; struct Figure;
struct Visitor {
    virtual void visit(const Paragraph&)=0;
    virtual void visit(const Figure&)=0;
    virtual ~Visitor()=default;
};
struct Element {
    virtual void accept(Visitor&) const=0;
    virtual ~Element()=default;
};
struct Paragraph : Element {
    unsigned words;
    explicit Paragraph(unsigned n):words(n){}
    void accept(Visitor& v) const override { v.visit(*this); }
};
struct Figure : Element {
    bool described;
    explicit Figure(bool d):described(d){}
    void accept(Visitor& v) const override { v.visit(*this); }
};
struct Time : Visitor {
    long long seconds=0;
    void visit(const Paragraph& p) override { seconds+=(p.words+2LL)/3; }
    void visit(const Figure&) override { seconds+=20; }
};
struct Audit : Visitor {
    int missing=0;
    void visit(const Paragraph&) override {}
    void visit(const Figure& f) override { if(!f.described) ++missing; }
};
int main(){
    Paragraph p(7); Figure a(true), b(false);
    const Element* doc[]={&p,&a,&b};
    Time t; Audit audit;
    for(auto item:doc){ item->accept(t); item->accept(audit); }
    std::cout << t.seconds << " " << audit.missing << "\n";
    assert(t.seconds==43 && audit.missing==1);
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
public class Plan {
    interface Visitor { void visit(Paragraph p); void visit(Figure f); }
    interface Element { void accept(Visitor v); }
    record Paragraph(int words) implements Element {
        public void accept(Visitor v){v.visit(this);}
    }
    record Figure(boolean described) implements Element {
        public void accept(Visitor v){v.visit(this);}
    }
    static class Time implements Visitor {
        long seconds;
        public void visit(Paragraph p){ seconds+=(p.words()+2L)/3; }
        public void visit(Figure f){ seconds+=20; }
    }
    static class Audit implements Visitor {
        int missing;
        public void visit(Paragraph p){}
        public void visit(Figure f){ if(!f.described()) missing++; }
    }
    public static void main(String[] args){
        Element[] doc={new Paragraph(7),new Figure(true),new Figure(false)};
        var t=new Time(); var a=new Audit();
        for(Element e:doc){ e.accept(t); e.accept(a); }
        System.out.println(t.seconds+" "+a.missing);
        assert t.seconds==43 && a.missing==1;
    }
}
```

```text
43 1
```

## Reading the result

The example assumes nonnegative, precomputed word counts. It runs two operations over n elements in O(n) time with constant additional visitor state. Traversing nested documents can require a stack proportional to depth. Keeping traversal in one place avoids counting children twice. Create a fresh accumulator per traversal. Sharing one mutable visitor between concurrent jobs mixes the results.

Adding a new table element changes the visitor interface and requires each operation to decide what a table means. That is the central cost. It can also be useful when you want compilation to identify every policy requiring review. If element types change more often than operations, ordinary virtual methods on the elements may be simpler.

## Interview questions

### Why do both accept implementations look identical?

The static type of this differs. That difference determines which overloaded visit method is selected before runtime dispatch chooses its implementation.

### Why not give every new visit method an empty default?

Some operations could then silently ignore a new element type. Use a default only when the omission is a deliberate, safe semantic choice.

### Does a visitor need direct access to private state?

Prefer small read-only queries exposing relevant facts. Giving every visitor privileged access ties independent operations to the representation and undermines encapsulation.

## Revision

Choose Visitor when the type family is stable and operations are growing. Trace both dynamic calls and the statically selected overload between them.
