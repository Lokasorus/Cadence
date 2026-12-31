{"id": "pattern-builder", "p": "lld", "g": "Design patterns", "title": "Builder", "level": "Intermediate", "tags": ["Prevent a half-configured export from escaping", "Design patterns"], "prerequisites": "Constructors, validation and value objects", "related": ["lifetime", "lld-state"], "sources": {"Coder Army · 28 · Builder": "https://www.youtube.com/watch?v=G4Ntl9KzIxY", "LLD repository · lecture 28": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2028", "Builder": "https://refactoring.guru/design-patterns/builder"}, "date": "2026-12-31"}

## Prevent a half-configured export from escaping

An export job needs a destination, page range and optional appendix. The first constructor accepts a string, two integers and a boolean. Calls such as Export("notes",7,2,true) compile while silently reversing the intended page range. Adding more flags soon makes positional calls difficult to audit. Setters on the product solve naming but expose an incomplete job to the print queue.

A Builder is a separate object that accumulates construction choices. It can temporarily represent an incomplete or inconsistent selection. The final build operation validates relationships between fields and creates an independent finished product. The mutable builder stays with the caller. The queue sees a valid job or receives nothing.

A fluent interface returns the builder so calls can be chained. That syntax alone supplies no correctness guarantee. In the example the required destination is supplied up front, the page range defaults to page one and the appendix defaults to off. A step builder could restrict the order of calls using separate interfaces. A director could encode a recurring sequence such as the standard weekly export.

```dot
node [shape=box,style=filled]
"Caller" -> "Builder" [label="destination, pages, appendix"]
"Builder" -> "Validate complete configuration" [label="build"]
"Validate complete configuration" -> "Reject range" [label="invalid"]
"Validate complete configuration" -> "Export job" [label="copy valid values"]
"Export job" -> "Print queue"
```

## Worked example

Build a job for pages 2 through 5 inclusive. That is four pages. Reuse the builder for pages 8 through 9 with the appendix on. The first job must remain unchanged. Finally request pages 7 through 2. Failure must occur at the construction boundary. A caller can correct the range and build again without mutating either earlier job.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <cassert>
#include <iostream>
#include <stdexcept>
#include <string>
class Job {
    const std::string path;
    const int first,last;
    const bool extra;
    Job(std::string p,int a,int b,bool x):path(p),first(a),last(b),extra(x) {}
public:
    class Builder;
    int count() const { return last-first+1; }
    void show() const {
        std::cout << path << " " << count() << " " << (extra?"yes":"no") << "\n";
    }
};
class Job::Builder {
    std::string dest;
    int a=1,b=1;
    bool x=false;
public:
    explicit Builder(std::string p):dest(p) {}
    Builder& pages(int from,int to) { a=from; b=to; return *this; }
    Builder& appendix(bool yes) { x=yes; return *this; }
    Job build() const {
        if (dest.empty() || a<1 || b<a) throw std::invalid_argument("invalid");
        return Job(dest,a,b,x);
    }
};
int main() {
    Job::Builder builder("notes");
    auto first=builder.pages(2,5).build();
    auto second=builder.pages(8,9).appendix(true).build();
    first.show(); second.show();
    assert(first.count()==4 && second.count()==2);
    try { builder.pages(7,2).build(); assert(false); }
    catch (const std::invalid_argument& e) { std::cout << e.what() << "\n"; }
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
public class Plan {
    record Job(String dest,int a,int b,boolean extra) {
        Job {
            if (dest==null || dest.isEmpty() || a<1 || b<a)
                throw new IllegalArgumentException("invalid");
        }
        int count(){ return b-a+1; }
        void show(){ System.out.println(dest+" "+count()+" "+(extra?"yes":"no")); }
    }
    static class Builder {
        final String path;
        int a=1,b=1;
        boolean extra;
        Builder(String path){ this.path=path; }
        Builder pages(int x,int y){ a=x; b=y; return this; }
        Builder appendix(boolean x){ extra=x; return this; }
        Job build(){ return new Job(path,a,b,extra); }
    }
    public static void main(String[] args) {
        var b=new Builder("notes");
        var first=b.pages(2,5).build();
        var second=b.pages(8,9).appendix(true).build();
        first.show(); second.show();
        assert first.count()==4 && second.count()==2;
        try { b.pages(7,2).build(); throw new AssertionError(); }
        catch (IllegalArgumentException e) { System.out.println(e.getMessage()); }
    }
}
```

```text
notes 4 no
notes 2 yes
invalid
```

## Reading the result

The Java record validates its canonical constructor so even direct construction is checked. C++ keeps its product constructor private. The example checks a nonempty destination label and an ordered positive range. Validating an actual file destination and checking document length belong to the later export boundary. Counting selected source pages excludes any appendix.

The scalar checks are constant time. C++ copies the destination string and Java retains an immutable String. Mutable nested lists would require snapshotting at build time. Keep builders confined to one operation or thread. Reuse carries options forward, so choose a fresh builder when forgotten options are a risk.

## Interview questions

### When is a named constructor preferable?

A small number of required choices and few variations may fit a factory function with named domain types. A builder adds extra state and another object to test.

### Where should validation happen?

Reject individually impossible values early when helpful and validate the combined invariants before publication. Every path that constructs a product must uphold the same guarantees.

### What does a director add?

It records a reusable construction sequence so a caller can request a standard configuration. Builders still supply the actual construction operations. A director is optional when the caller already knows the sequence.

## Revision

Keep temporary mutation separate from the finished product. Test defaults, invalid combinations, builder reuse and independence of earlier results.
