{"id": "pattern-prototype", "p": "lld", "g": "Design patterns", "title": "Prototype", "level": "Intermediate", "tags": ["Duplicate a configured layout without copying its identity", "Design patterns"], "prerequisites": "Copying, interfaces and object identity", "related": ["lld-copy", "copy-construction"], "sources": {"Coder Army · 36 · Prototype": "https://www.youtube.com/watch?v=KMQFNV8LFec", "LLD repository · lecture 36": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2036", "Prototype": "https://refactoring.guru/design-patterns/prototype"}, "date": "2026-12-31"}

## Duplicate a configured layout without copying its identity

Creating an exam worksheet involves selecting a layout, adding section titles and tuning the order of questions. A teacher often wants a second worksheet with one change. Reconstructing it by calling every setter duplicates the setup recipe and requires the client to know the concrete type. Reusing the original object makes a later edit change the template itself.

Prototype lets the client ask an existing configured object for an independent copy through a common operation. The implementation knows the concrete type and can preserve its specialized fields. A registry can hold named prototypes when many callers start from the same configuration. The registry must return clones rather than writable aliases to its templates.

## Define the copy boundary

An exam name identifies the new worksheet. The section list is editable and must be independent. A shared immutable resource could be reused. A database identity, open file or execution lock would need an explicit policy. A language's default shallow clone cannot infer those domain choices. The code below uses a virtual copy operation with a new visible name and value copies of the sections.

```dot
node [shape=box,style=filled]
"Teacher" -> "Layout interface" [label="duplicate(B)"]
"Exam A" -> "Layout interface" [arrowhead=empty]
"Exam A" -> "Exam B" [style=dashed,label="creates copy"]
"Exam A" -> "A · Algebra" [dir=both,arrowtail=diamond,arrowhead=none]
"Exam B" -> "B · Algebra, Proofs" [dir=both,arrowtail=diamond,arrowhead=none]
```

## Worked example

Start with exam A containing Algebra. Duplicate through a reference to Layout, naming the result B. Append Proofs to B. Both copies still show Algebra first, but only B shows Proofs. Copy B again to C and verify the current configuration is copied. The registry case would instead deliberately copy A for every fresh blank exam.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <cassert>
#include <iostream>
#include <memory>
#include <string>
#include <vector>
#include <stdexcept>
using namespace std;
struct Layout {
    virtual unique_ptr<Layout> duplicate(string name) const=0;
    virtual void add(string section)=0;
    virtual string show() const=0;
    virtual ~Layout()=default;
};
class Exam final : public Layout {
    string name;
    vector<string> parts;
public:
    explicit Exam(string n):name(n) {
        if (n.empty()) throw invalid_argument("name");
    }
    unique_ptr<Layout> duplicate(string n) const override {
        auto copy=make_unique<Exam>(n);
        copy->parts=parts;
        return copy;
    }
    void add(string s) override { parts.push_back(s); }
    string show() const override {
        string result=name;
        for (const auto& s:parts) result+=" "+s;
        return result;
    }
};
int main() {
    Exam a("A"); a.add("Algebra");
    const Layout& base=a;
    auto b=base.duplicate("B");
    b->add("Proofs");
    cout << a.show() << "\n" << b->show() << "\n";
    assert(a.show()=="A Algebra");
    assert(b->duplicate("C")->show()=="C Algebra Proofs");
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.ArrayList;
public class Plan {
    interface Layout {
        Layout duplicate(String name);
        void add(String section);
        String show();
    }
    static final class Exam implements Layout {
        private final String name;
        private final ArrayList<String> parts=new ArrayList<>();
        Exam(String name){
            if (name==null || name.isEmpty()) throw new IllegalArgumentException();
            this.name=name;
        }
        public Exam duplicate(String other) {
            var copy=new Exam(other);
            copy.parts.addAll(parts);
            return copy;
        }
        public void add(String s){ parts.add(s); }
        public String show(){ return parts.isEmpty()?name:name+" "+String.join(" ",parts); }
    }
    public static void main(String[] args) {
        Layout a=new Exam("A");
        a.add("Algebra");
        var b=a.duplicate("B");
        b.add("Proofs");
        System.out.println(a.show()+"\n"+b.show());
        assert a.show().equals("A Algebra");
        assert b.duplicate("C").show().equals("C Algebra Proofs");
    }
}
```

```text
A Algebra
B Algebra Proofs
```

## Reading the result

C++ copies the vector and each string value. Java creates a fresh list and reuses immutable String elements. Both avoid slicing and let the caller operate through Layout. Copying k references in Java takes O(k) space and time. C++ additionally copies the text payload. If sections become mutable objects both implementations need a fresh review of what is shared.

The exercise validates that names are nonempty. A repository should assign durable unique IDs. Do not clone a live template while another thread edits it without capturing a consistent snapshot. Register an immutable prototype or protect the copy operation. When copying a large object is expensive, compare it with rebuilding from a small immutable specification.

## Interview questions

### Why expose the operation on the base type?

The caller can duplicate an object selected dynamically without a switch or knowledge of the concrete constructor. The implementation retains responsibility for its private state.

### Is Prototype always faster than a factory?

No. Copying large mutable structures may cost more than creating a fresh instance. Measure initialization, copying, allocation and any shared immutable resources.

### How would you handle repeated references inside a cloned document?

Decide which identities must remain shared. Use a map from original object identity to its clone while traversing owned mutable nodes. Reuse immutable objects deliberately and exclude external handles.

## Revision

Use a configured instance as the starting point. Specify the identity, copy and ownership policy for every important field, then mutate one clone to prove independence.
