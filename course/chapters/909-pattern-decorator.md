{"id": "pattern-decorator", "p": "lld", "g": "Design patterns", "title": "Decorator", "level": "Intermediate", "tags": ["Add report features one wrapper at a time", "Design patterns"], "prerequisites": "Interface substitution and object ownership", "related": ["pattern-adapter", "prefer-composition"], "sources": {"Coder Army · 13 · Decorator": "https://www.youtube.com/watch?v=Z9rFlZClYNI", "LLD repository · lecture 13": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2013", "Decorator": "https://refactoring.guru/design-patterns/decorator"}, "date": "2026-12-31"}

## Add report features one wrapper at a time

A reader can export a plain note, a numbered note, a boxed note or a numbered and boxed note. A dedicated class per combination grows exponentially with the number of independent options. Worse, a change in how numbering works must be reproduced in every numbered variant.

Decorator gives each feature a wrapper that implements the same operation as the wrapped object. A wrapper can do work before or after delegating. The outer caller sees only the component interface. A wrapper can itself wrap another wrapper, so the application can assemble a particular combination at runtime without changing the original component.

Order is a business decision. Boxing a numbered note puts the number inside the brackets. Numbering a boxed note puts it outside. Make the sequence visible in the construction code and preserve the base contract. If a component promises plain text, returning an entirely different binary format would break the promise.

```dot
"Caller" -> "Box wrapper" [label="render"]
"Box wrapper" -> "Number wrapper" [label="delegate"]
"Number wrapper" -> "Plain note" [label="delegate"]
"Plain note" -> "1. Read" [style=dashed,label="number added"]
"1. Read" -> "[1. Read]" [style=dashed,label="box added"]
```

## Worked example

The first chain is Box(Number(Note)). Starting at the outside, Box requests its inner text. Number requests the plain note and prefixes 1. Box adds brackets. The second chain reverses the wrappers. Both call the base once. A separate test checks that the unwrapped note still renders as Read.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <memory>
#include <string>
#include <cassert>
#include <utility>
#include <stdexcept>
using namespace std;
struct View {
    virtual string render() const=0;
    virtual ~View()=default;
};
struct Note : View { string render() const override { return "Read"; } };
class Wrap : public View {
protected:
    shared_ptr<const View> inner;
public:
    explicit Wrap(shared_ptr<const View> v):inner(move(v)) {
        if(!inner) throw invalid_argument("empty view");
    }
};
struct Box : Wrap {
    using Wrap::Wrap;
    string render() const override { return "["+inner->render()+"]"; }
};
struct Number : Wrap {
    using Wrap::Wrap;
    string render() const override { return "1. "+inner->render(); }
};
int main(){
    auto note=make_shared<Note>();
    Box a(make_shared<Number>(note));
    Number b(make_shared<Box>(note));
    cout << a.render() << "\n" << b.render() << "\n";
    assert(a.render()!=b.render() && note->render()=="Read");
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.Objects;
public class Plan {
    interface View { String render(); }
    record Box(View inside) implements View {
        Box { Objects.requireNonNull(inside); }
        public String render(){ return "["+inside.render()+"]"; }
    }
    record Numbered(View inside) implements View {
        Numbered { Objects.requireNonNull(inside); }
        public String render(){ return "1. "+inside.render(); }
    }
    public static void main(String[] args) {
        View note=()->"Read";
        View a=new Box(new Numbered(note)), b=new Numbered(new Box(note));
        System.out.println(a.render()+"\n"+b.render());
        assert !a.render().equals(b.render()) && note.render().equals("Read");
    }
}
```

```text
[1. Read]
1. [Read]
```

## Reading the result

The C++ chains share a read-only base object. Both Java wrappers require a usable child. A chain of d wrappers adds d method calls and O(d) stack depth. If every layer copies a length-n string and adds a constant amount of text, total copied characters can reach O(dn + d²). A streaming renderer can instead write prefixes, content and suffixes to one destination.

Keep wrappers stateless when sharing a chain across threads. A running sequence counter would need per-document ownership or synchronization. Limit the depth of a chain built from user settings. Validate combinations where repeating a wrapper would be meaningless.

## Interview questions

### Why does the wrapper implement the same interface?

This permits another wrapper or client to treat the enhanced component like the original. A different interface would prevent arbitrary stacking.

### How is a decorator different from a proxy?

A decorator primarily adds behavior. A proxy primarily controls access to a subject, for example delaying creation. Similar class shapes can serve different intentions.

### Where should a measurement wrapper go?

Put it outside to measure the complete operation or inside to isolate the underlying work. Name the metric so its coverage is clear, especially around retries.

## Revision

Write out the nesting order, trace delegation inward and trace results outward. Check the base remains valid and include copying costs in the performance analysis.
