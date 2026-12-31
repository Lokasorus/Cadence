{"id": "pattern-proxy", "p": "lld", "g": "Design patterns", "title": "Proxy", "level": "Intermediate", "tags": ["Delay loading a preview until the first open", "Design patterns"], "prerequisites": "Interfaces and lazy initialization", "related": ["pattern-decorator", "pattern-singleton"], "sources": {"Coder Army · 21 · Proxy": "https://www.youtube.com/watch?v=xuT6OOYVJTQ", "LLD repository · lecture 21": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2021", "Proxy": "https://refactoring.guru/design-patterns/proxy"}, "date": "2026-12-31"}

## Delay loading a preview until the first open

A course index contains 500 chapter previews. Opening the list should display titles without decoding 500 documents. The original constructor loads every document into memory. A second attempt passes paths to every UI component and asks each one to decide when to load. That spreads loading policy and failure handling across the interface.

A virtual Proxy implements the same operation as the real subject and postpones creating that subject until required. A caller can hold a Preview and request text without knowing whether a heavy document exists yet. A protection proxy might guard access. A remote proxy might represent a service. Here the sole added responsibility is lazy creation and reuse.

Define observable semantics. For a fixed document version the first successful read creates one immutable subject. Later reads return the same contents. A failed load leaves the proxy empty so a subsequent call can try again. The fixture uses a deterministic in-memory loader to expose exactly when work occurs.

```dot
"Chapter list" -> "Preview interface" [arrowhead=vee,style=dashed]
"Lazy proxy" -> "Preview interface" [arrowhead=empty]
"Document" -> "Preview interface" [arrowhead=empty]
"Lazy proxy" -> "Document" [style=dashed,label="loads on first read"]
```

## Worked example

Construct the proxy. The loader count is zero. A first request fails with an unavailable result. The count becomes one and the subject remains absent. The second request succeeds and publishes the completed document. A third request reuses it, leaving the count at two. Assigning a half-built document before successful loading would break that retry behavior.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <memory>
#include <iostream>
#include <cassert>
#include <string>
#include <stdexcept>
using namespace std;
struct Preview {
    virtual string read()=0;
    virtual ~Preview()=default;
};
struct Document : Preview {
    string read() override { return "Trees"; }
};
struct Loader {
    int attempts=0;
    unique_ptr<Preview> load() {
        if(++attempts==1) throw runtime_error("offline");
        return make_unique<Document>();
    }
};
class Lazy : public Preview {
    Loader& loader;
    unique_ptr<Preview> real;
public:
    explicit Lazy(Loader& l):loader(l) {}
    string read() override {
        if(!real) real=loader.load();
        return real->read();
    }
};
int main() {
    Loader l; Lazy proxy(l);
    cout << l.attempts << "\n";
    try { proxy.read(); assert(false); }
    catch(const runtime_error& e){ cout << e.what() << "\n"; }
    auto a=proxy.read(), b=proxy.read();
    cout << a << " " << b << " " << l.attempts << "\n";
    assert(l.attempts==2 && a==b);
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
public class Plan {
    interface Preview { String read(); }
    static class Loader {
        int attempts;
        Preview load(){
            if(++attempts==1) throw new IllegalStateException("offline");
            return ()->"Trees";
        }
    }
    static class Lazy implements Preview {
        private final Loader loader;
        private Preview real;
        Lazy(Loader l){ loader=l; }
        public String read(){
            if(real==null) real=loader.load();
            return real.read();
        }
    }
    public static void main(String[] args){
        var l=new Loader();
        Preview p=new Lazy(l);
        System.out.println(l.attempts);
        try { p.read(); throw new AssertionError(); }
        catch(IllegalStateException e){ System.out.println(e.getMessage()); }
        String a=p.read(), b=p.read();
        System.out.println(a+" "+b+" "+l.attempts);
        assert l.attempts==2 && a.equals(b);
    }
}
```

```text
0
offline
Trees Trees 2
```

## Reading the result

Each proxy has constant overhead before first use. A real decoder would take work and retained space proportional to document size. Returning a string by value can also copy the payload. Caching every opened preview forever eventually approaches eager loading. Use versioned keys and a memory budget where appropriate.

These versions assume serialized calls. Concurrent first calls can race. Protect publication using a suitable initialization primitive or a shared in-flight future and define how failures are cleared. A remote implementation needs explicit timeouts. Unlimited retries during an outage can overwhelm a dependency.

## Interview questions

### Why is the initial exception part of the example?

It tests whether creation failure leaves the proxy usable. A happy-path demonstration alone can hide a broken partial cache entry.

### How does this differ from a singleton?

Different document IDs can each have a proxy and a distinct real subject. The question is when access occurs, not how many instances exist globally.

### How do you handle a document changed after the first read?

Bind the proxy to a particular version or compare an explicit freshness token and replace the cached subject safely. Tell callers which consistency guarantee applies.

## Revision

Retain the public interface, state what the proxy controls and trace the uninitialized, failed, ready and stale cases.
