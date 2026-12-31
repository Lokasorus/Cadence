{"id": "pattern-singleton", "p": "lld", "g": "Design patterns", "title": "Singleton", "level": "Intermediate", "tags": ["One read-only catalog for the process", "Design patterns"], "prerequisites": "Static storage, lifetime and synchronization", "related": ["lld-static", "dependency-injection"], "sources": {"Coder Army · 10 · Singleton": "https://www.youtube.com/watch?v=CD3meit-WDc", "LLD repository · lecture 10": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2010", "Singleton": "https://refactoring.guru/design-patterns/singleton", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## One read-only catalog for the process

A desktop reader loads a fixed table of built-in export formats. Each window parses an identical table. Sharing one immutable catalog avoids repeated initialization. A singleton combines a restriction on construction with a common access point. Those are two independent decisions. An application could also construct one catalog at startup and inject it into every window, preserving the same resource count while making dependencies visible.

First choose the scope of uniqueness. This example requires one instance for callers using the same definition in a program. Separate processes and independently loaded application components can have separate state. A singleton cannot allocate one globally unique booking number across a cluster. A per-user language preference also has the wrong scope for a process-wide instance.

## Construction and publication

In C++ a private constructor prevents direct creation. Deleting the copy and assignment operations closes another path to duplication. A function-local static object initializes when control first reaches its declaration. Standard C++11 and later synchronize that initialization. In Java an enum with one constant provides one instance for a particular loaded enum class. The runtime handles class initialization. Both examples publish only immutable options.

```dot
node [shape=record,style=filled]
a [label="Preview"]; b [label="Exporter"]
s [label="{Formats|− names : values\l− Formats()\l|+ instance() : Formats\l+ supports(name) : Boolean\l}"]
{a b} -> s [style=dashed,arrowhead=vee,label="reads"]
```

## Worked example

Preview asks for the catalog before any export exists. The first request creates the table containing pdf and txt. The export path then asks independently. Compare identity to check whether the two references denote the same object. Compare actual answers as well. A test checking identity alone would happily pass for a shared empty catalog.

Both versions deliberately use lowercase exact input. A case-insensitive policy would need normalization at a specified boundary. The expected answers check one supported name and one missing name.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <cassert>
#include <iostream>
#include <set>
#include <string>
class Formats final {
    const std::set<std::string> names{"pdf","txt"};
    Formats()=default;
public:
    Formats(const Formats&)=delete;
    Formats& operator=(const Formats&)=delete;
    static const Formats& instance() {
        static const Formats catalog;
        return catalog;
    }
    bool supports(const std::string& name) const {
        return names.count(name)!=0;
    }
};
int main() {
    const auto& preview=Formats::instance();
    const auto& exportPath=Formats::instance();
    assert(&preview==&exportPath);
    std::cout << std::boolalpha << (&preview==&exportPath) << " "
              << preview.supports("pdf") << " " << exportPath.supports("avi") << "\n";
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.Set;
public class Plan {
    enum Formats {
        INSTANCE;
        private final Set<String> names=Set.of("pdf","txt");
        boolean supports(String name) { return names.contains(name); }
    }
    public static void main(String[] args) {
        var preview=Formats.INSTANCE;
        var exportPath=Formats.INSTANCE;
        assert preview==exportPath;
        System.out.println((preview==exportPath)+" "+preview.supports("pdf")
                           +" "+exportPath.supports("avi"));
    }
}
```

```text
true true false
```

## Reading the result

The catalog access costs constant work after initialization. The C++ tree uses O(log n) comparisons for n names. Both representations store O(n) names. The Java set is immutable, and the C++ accessor returns a const reference. Never free a borrowed instance. Avoid relying on its availability from unrelated static destructors.

Thread-safe construction only governs creation and publication. Adding a mutable hit counter creates a separate synchronization problem. The example tests identity sequentially. It relies on the languages' initialization guarantees and makes no claim to stress-test parallel startup. If tests need independent catalog contents, inject a reader interface and keep any singleton decision at assembly time.

## Interview questions

### Why avoid a hand-written null check followed by allocation?

Concurrent first callers may both observe an empty pointer. Correct publication requires language or library synchronization. A built-in initialization mechanism is simpler to verify.

### When is eager construction preferable?

If every request requires the catalog and loading may fail, initialization at startup can detect a broken configuration before the application accepts work. Lazy initialization postpones that cost to the first caller.

### How would you add tenant-specific formats?

Keep common immutable defaults and supply a tenant-scoped overlay. Enforce tenant identity when selecting it and avoid caching one user's mutable preferences in a global instance.

## Revision

Prove that one instance is appropriate for the chosen scope. Separate construction safety, state safety and lifetime. Prefer explicit injection when uniqueness is merely an assembly decision.
