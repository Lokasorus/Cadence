{"id": "pattern-iterator", "p": "lld", "g": "Design patterns", "title": "Iterator", "level": "Intermediate", "tags": ["Traverse a course without exposing its storage", "Design patterns"], "prerequisites": "Collections, indices and nested loops", "related": ["lld-aggregation", "structures"], "sources": {"Coder Army · 29 · Iterator": "https://www.youtube.com/watch?v=30fveBRLqMw", "LLD repository · lecture 29": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2029", "Iterator": "https://refactoring.guru/design-patterns/iterator"}, "date": "2026-12-31"}

## Traverse a course without exposing its storage

A study course stores modules and each module stores chapter IDs. A reader wants Next chapter and a progress exporter wants every chapter in order. Both clients copy nested loops. When an empty module appears, one client indexes its first element and crashes. Flattening the entire course into a new list before every read fixes navigation but wastes memory for clients that only read the first chapter.

Iterator separates traversal state from the collection. Each cursor remembers a module index and a position within that module. The next operation consumes exactly one element. A normalization step skips exhausted and empty modules. The collection owns the structure and separate cursors can advance independently.

## Establish the cursor invariant

Whenever a cursor is ready to return a value, its indices refer to an existing chapter. Otherwise the module index equals the number of modules. Normalize at construction and again immediately after consuming an element. This keeps the boundary logic in one place. The C++ example uses a small pull cursor with a boolean outcome. The Java version implements the standard Iterator contract.

```dot
"Modules" -> "0 · empty" -> "1 · A, B" -> "2 · empty" -> "3 · C"
"Cursor" -> "1 · A, B" [style=dashed,label="first valid row"]
"3 · C" -> "Exhausted"
```

## Worked example

For [[], [A,B], [], [C]], normalization skips row zero. Reading A leaves the cursor at B. Consuming B advances through the empty row to C. A second cursor created over the same course still starts at A. A subsequent call after C must signal exhaustion in a documented way.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <vector>
#include <iostream>
#include <string>
#include <cassert>
using Course=std::vector<std::vector<std::string>>;
class Cursor {
    const Course& rows;
    std::size_t m=0,i=0;
    void normalize(){
        while(m<rows.size() && i==rows[m].size()){ ++m; i=0; }
    }
public:
    explicit Cursor(const Course& c):rows(c){ normalize(); }
    Cursor(Course&&)=delete;
    bool next(std::string& out){
        if(m==rows.size()) return false;
        out=rows[m][i];
        ++i; normalize();
        return true;
    }
};
int main(){
    const Course data{{},{"A","B"},{},{"C"}};
    Cursor a(data),b(data);
    std::string s;
    while(a.next(s)) std::cout << s;
    std::cout << "\n";
    assert(!a.next(s) && s=="C");
    if(b.next(s)) std::cout << s << "\n";
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.*;
public class Plan {
    static class Cursor implements Iterator<String> {
        final List<List<String>> rows;
        int m,i;
        Cursor(List<List<String>> data){ rows=data; normalize(); }
        private void normalize(){
            while(m<rows.size() && i==rows.get(m).size()){ m++; i=0; }
        }
        public boolean hasNext(){ return m<rows.size(); }
        public String next(){
            if(!hasNext()) throw new NoSuchElementException();
            String value=rows.get(m).get(i++);
            normalize();
            return value;
        }
    }
    public static void main(String[] args){
        List<List<String>> rows=List.of(List.of(),List.of("A","B"),List.of(),List.of("C"));
        Cursor a=new Cursor(rows), b=new Cursor(rows);
        a.forEachRemaining(System.out::print);
        System.out.println();
        System.out.println(b.next());
        try { a.next(); throw new AssertionError(); }
        catch(NoSuchElementException expected) { assert !a.hasNext(); }
    }
}
```

```text
ABC
A
```

## Reading the result

With random-access storage, a full traversal costs O(modules + chapters) plus text copying and output. An individual advance can cross many empty modules. Each module boundary is crossed only once per cursor. The cursor stores two indices and a reference. It avoids allocating a flattened collection.

The sample traverses a stable structure. In C++ the referenced course must outlive the cursor. A const reference cannot prevent another alias from changing the vector. Java's fixture uses nested immutable lists. For an actively edited course, choose a versioned snapshot or detect a changed version and invalidate the cursor rather than silently skipping chapters.

## Interview questions

### Why keep the cursor outside the course?

Two readers can traverse at different speeds. A single current index on the course would couple their positions.

### Should hasNext consume an item?

No. Repeated availability checks should not change what next returns. Internal lookahead may buffer data but must preserve the public sequence.

### How would a paginated remote iterator differ?

It needs an explicit page token, stable ordering, a policy for retrying fetches and a way to distinguish an empty final page from a failed request. Local indices alone cannot guarantee stable pagination during writes.

## Revision

Write a valid-or-exhausted invariant. Check empty leading, middle and trailing modules, independent traversals and calls after exhaustion.
