{"id": "pattern-flyweight", "p": "lld", "g": "Design patterns", "title": "Flyweight", "level": "Advanced", "tags": ["Share glyph styles without sharing cursor position", "Design patterns"], "prerequisites": "Immutable values, caches and ownership", "related": ["lld-static", "lld-copy"], "sources": {"Coder Army · 30 · Flyweight": "https://www.youtube.com/watch?v=vNSRcegCO8E", "LLD repository · lecture 30": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2030", "Flyweight": "https://refactoring.guru/design-patterns/flyweight"}, "date": "2026-12-31"}

## Share glyph styles without sharing cursor position

A note editor draws thousands of characters but uses only a small set of font styles. Storing full font metadata inside each glyph repeats the same family, size and weight. Reusing one mutable glyph for every character would introduce a different bug. Moving one character would move every occurrence of that glyph.

Flyweight separates intrinsic state that many occurrences can share from extrinsic state that varies for each use. A style's family and point size are intrinsic here. The character and its position stay on the occurrence. A pool returns a canonical immutable style for a complete key. Drawing combines the style with occurrence data.

The boundary depends on the domain. An animation that changes opacity per occurrence should keep opacity outside the shared style, or include it in the key and accept a larger pool. Omitting a property that affects rendering can make distinct glyphs appear identical.

```dot
{rank=same; a [label="A at x=0"]; b [label="B at x=8"]; c [label="C at x=16"]}
{a b} -> "Serif · 12 pt"
c -> "Serif · 18 pt"
"Style pool" -> {"Serif · 12 pt" "Serif · 18 pt"} [style=dashed,label="interns"]
```

## Worked example

Assume 10,000 glyphs, 40 bytes of duplicated style information each and two unique styles. Without sharing, style payload is 400,000 bytes. With an eight-byte reference on each glyph and two 40-byte style records it becomes 80,080 bytes before bookkeeping. Savings are 319,920 bytes under these assumptions. Actual allocations, map nodes, alignment and ownership handles can change the result.

The code checks identity, not just value equality. A and B share the 12-point style. C needs a distinct 18-point style. Moving A does not affect B.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <map>
#include <memory>
#include <string>
#include <cassert>
#include <iostream>
#include <stdexcept>
using namespace std;
struct Style { string family; int size; };
class Pool {
    map<pair<string,int>,shared_ptr<const Style>> styles;
public:
    shared_ptr<const Style> get(string family,int size) {
        if(family.empty() || size<=0) throw invalid_argument("style");
        auto key=make_pair(family,size);
        auto it=styles.find(key);
        if(it!=styles.end()) return it->second;
        auto value=make_shared<const Style>(Style{family,size});
        styles.emplace(key,value);
        return value;
    }
    size_t count() const { return styles.size(); }
};
struct Glyph { char ch; int x; shared_ptr<const Style> style; };
int main(){
    Pool p;
    Glyph a{'A',0,p.get("Serif",12)}, b{'B',8,p.get("Serif",12)};
    Glyph c{'C',16,p.get("Serif",18)};
    a.x=3;
    cout << p.count() << " " << a.x << " " << b.x << "\n";
    assert(a.style==b.style && a.style!=c.style && b.x==8);
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.HashMap;
public class Plan {
    record Style(String family,int size) {
        Style { if(family.isEmpty() || size<=0) throw new IllegalArgumentException(); }
    }
    static class Pool {
        final HashMap<Style,Style> entries=new HashMap<>();
        Style get(String f,int size){
            Style key=new Style(f,size);
            return entries.computeIfAbsent(key,k->k);
        }
    }
    record Glyph(char ch,int x,Style style) {}
    public static void main(String[] args){
        Pool p=new Pool();
        var a=new Glyph('A',0,p.get("Serif",12));
        var b=new Glyph('B',8,p.get("Serif",12));
        var c=new Glyph('C',16,p.get("Serif",18));
        a=new Glyph(a.ch(),3,a.style());
        System.out.println(p.entries.size()+" "+a.x()+" "+b.x());
        assert a.style()==b.style() && a.style()!=c.style();
    }
}
```

```text
2 3 8
```

## Reading the result

For k styles and n occurrences the retained representation stores k style records and n handles. The C++ tree uses logarithmic key comparisons. Java uses expected constant hash lookups for bounded keys but creates a temporary key for each request. The numeric estimate uses hypothetical lightweight references. A C++ shared pointer can occupy more than one machine word.

Scope a pool to a document or use bounded retention when arbitrary style combinations can arrive. Strong references in a global pool may retain every style forever. A concurrent pool needs a synchronized lookup-and-insert operation if canonical identity matters.

## Interview questions

### When does pooling waste memory?

If almost every occurrence has a unique style, the map and reference overhead may exceed any sharing benefit. Measure the actual repetition ratio.

### Why require immutable shared state?

Changing one shared style would alter all glyphs referencing it. Editing one glyph should select another style and update only that occurrence.

### Can you evict a style while glyphs still reference it?

Strong handles can keep the old style alive. A later lookup may produce a second equal object. That is acceptable only if the contract promises equivalent rendering without permanent identity.

## Revision

Identify a complete immutable key, keep occurrence-specific data outside it and compare retained memory against lookup and lifetime costs.
