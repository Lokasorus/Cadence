{"id": "pattern-facade", "p": "lld", "g": "Design patterns", "title": "Facade", "level": "Intermediate", "tags": ["Offer one operation for preparing a study pack", "Design patterns"], "prerequisites": "Workflow boundaries and errors", "related": ["srp", "lld-dependency"], "sources": {"Coder Army · 17 · Facade": "https://www.youtube.com/watch?v=0KlnSdvsojc", "LLD repository · lecture 17": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2017", "Facade": "https://refactoring.guru/design-patterns/facade"}, "date": "2026-12-31"}

## Offer one operation for preparing a study pack

A phone, a desktop and a scheduled job each need to export a study pack. Every caller individually loads a note, formats it and publishes an artifact. The scheduled job skips the empty-note check and replaces a useful previous export with an empty one. The problem is that every caller must know the subsystem's protocol.

Facade exposes a higher-level operation for a common task. The facade decides which collaborators to call and in what order. A source owns retrieval, a renderer owns formatting and a destination owns publication. The facade should not absorb the internal algorithms of these components. Advanced clients can still use lower-level operations if that is a deliberate part of the API.

Specify failure behavior before implementing the shortcut. A missing note returns false and preserves the previous destination. A successful export replaces it with a complete new string. The destination here is process memory. Calling the facade alone gives no distributed transaction guarantee.

```dot
"Desktop" -> "Pack facade"
"Scheduled job" -> "Pack facade"
"Pack facade" -> "1 · Load source" -> "2 · Render candidate" -> "3 · Publish"
"1 · Load source" -> "Stop, retain previous pack" [label="empty"]
```

## Worked example

The destination begins with old. Attempting to export an empty note stops before rendering and leaves old visible. A second request uses Trees. Its candidate becomes PACK Trees, which is then published. The output shows both the returned status and the retained value so a false return that accidentally overwrites the destination would fail the example.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <string>
#include <iostream>
#include <cassert>
using namespace std;
struct Source { string note; string load() const { return note; } };
struct Renderer { string format(const string& s) const { return "PACK "+s; } };
struct Destination {
    string current="old";
    void publish(string next) { current.swap(next); }
};
class Pack {
    const Source& src;
    const Renderer& renderer;
    Destination& dst;
public:
    Pack(const Source& s,const Renderer& r,Destination& d):src(s),renderer(r),dst(d) {}
    bool build() const {
        auto note=src.load();
        if(note.empty()) return false;
        dst.publish(renderer.format(note));
        return true;
    }
};
int main(){
    Source source{""}; Renderer renderer; Destination target;
    Pack pack(source,renderer,target);
    bool ok=pack.build();
    cout << boolalpha << ok << " " << target.current << "\n";
    assert(!ok && target.current=="old");
    source.note="Trees";
    ok=pack.build();
    cout << ok << " " << target.current << "\n";
    assert(ok && target.current=="PACK Trees");
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.function.Supplier;
import java.util.function.UnaryOperator;
public class Plan {
    static class Destination { String current="old"; }
    record Pack(Supplier<String> source,UnaryOperator<String> format,Destination target) {
        boolean build(){
            String note=source.get();
            if(note.isEmpty()) return false;
            String candidate=format.apply(note);
            target.current=java.util.Objects.requireNonNull(candidate);
            return true;
        }
    }
    public static void main(String[] args){
        var dst=new Destination();
        for(String input:new String[]{"","Trees"}){
            var pack=new Pack(()->input,s->"PACK "+s,dst);
            boolean ok=pack.build();
            System.out.println(ok+" "+dst.current);
            if(!ok) assert dst.current.equals("old");
        }
        assert dst.current.equals("PACK Trees");
    }
}
```

```text
false old
true PACK Trees
```

## Reading the result

The facade stages a complete candidate before replacing the output. For a note of n characters, temporary storage and work are O(n). A large pack can stream to a temporary file, check success and publish by a suitable atomic replacement when the filesystem supports it. Cleanup on interruption needs its own design. Concurrent publishers can still overwrite one another. Use version checks if the latest request must win.

A small facade is useful when several clients repeat the same ordering. If every operation is a direct pass-through or the facade starts managing unrelated business rules, reconsider its boundary.

## Interview questions

### How does Facade differ from Adapter?

A facade offers a simpler use case over several operations. An adapter translates an existing component to a particular expected interface.

### Why keep the old destination until rendering succeeds?

A formatting failure should not destroy a previously usable result. Delaying publication gives a clear commit point.

### What if two independent external systems must be updated?

Define a recoverable workflow with durable intent and idempotent steps or compensating actions. A single method name cannot make two remote commits atomic.

## Revision

Hide the repeated protocol behind a meaningful operation, preserve subsystem responsibilities and define the visible result of partial failure.
