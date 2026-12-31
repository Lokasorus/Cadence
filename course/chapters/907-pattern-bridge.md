{"id": "pattern-bridge", "p": "lld", "g": "Design patterns", "title": "Bridge", "level": "Intermediate", "tags": ["Vary the content and delivery channel independently", "Design patterns"], "prerequisites": "Composition and runtime polymorphism", "related": ["prefer-composition", "strategy"], "sources": {"Coder Army · 25 · Bridge": "https://www.youtube.com/watch?v=KVf8dwgTbiM", "LLD repository · lecture 25": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2025", "Bridge": "https://refactoring.guru/design-patterns/bridge"}, "date": "2026-12-31"}

## Vary the content and delivery channel independently

An application sends a short reminder or a detailed digest. Both can go to an inbox or a terminal. Four subclasses seem manageable until a third message style and a third channel create nine pairings. Each pair repeats a little formatting and a little delivery. Fixing inbox routing now touches every subclass that happens to use it.

Bridge separates two dimensions that must evolve independently. The abstraction supplies a high-level operation to clients. A refined abstraction decides what to say. An implementor supplies lower-level operations, here writing a complete line. Concrete implementors choose where it goes. The abstraction keeps a reference to the implementor and delegates the final step.

This split relies on the low-level contract being expressive enough for every high-level variant. If a digest requires tables but a channel accepts only text, define a plain-text fallback, negotiate capabilities or forbid that pairing explicitly.

```dot
node [shape=box,style=filled]
{rank=same; notice [label="Notice\npublish()"]; out [label="Channel\nwrite(line)"]}
notice -> out [label="uses"]
notice -> {"Reminder" "Digest"} [dir=back,arrowtail=empty]
out -> {"Inbox" "Terminal"} [dir=back,arrowtail=empty]
```

## Worked example

A reminder with two tasks uses the terminal. A digest of the same tasks uses the inbox. Switching the digest to terminal changes only the chosen channel. The formatting remains Summary 2 tasks in both cases. A log of three lines makes the pairing visible without contacting any external service.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <string>
#include <cassert>
using namespace std;
struct Channel {
    virtual string write(string line) const=0;
    virtual ~Channel()=default;
};
struct Inbox : Channel {
    string write(string s) const override { return "inbox "+s; }
};
struct Terminal : Channel {
    string write(string s) const override { return "terminal "+s; }
};
class Notice {
    const Channel& out;
    virtual string format(int n) const=0;
public:
    explicit Notice(const Channel& c):out(c) {}
    virtual ~Notice()=default;
    string publish(int n) const { return out.write(format(n)); }
};
struct Reminder : Notice {
    using Notice::Notice;
    string format(int n) const override { return "due "+to_string(n); }
};
struct Digest : Notice {
    using Notice::Notice;
    string format(int n) const override { return "Summary "+to_string(n)+" tasks"; }
};
int main() {
    Terminal t; Inbox i;
    Reminder a(t); Digest b(i), c(t);
    cout << a.publish(2) << "\n" << b.publish(2) << "\n" << c.publish(2) << "\n";
    assert(b.publish(2)=="inbox Summary 2 tasks");
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
public class Plan {
    interface Channel { String write(String line); }
    static abstract class Notice {
        private final Channel out;
        Notice(Channel c){ out=c; }
        abstract String format(int n);
        final String publish(int n){ return out.write(format(n)); }
    }
    static class Reminder extends Notice {
        Reminder(Channel c){ super(c); }
        String format(int n){ return "due "+n; }
    }
    static class Digest extends Notice {
        Digest(Channel c){ super(c); }
        String format(int n){ return "Summary "+n+" tasks"; }
    }
    public static void main(String[] args) {
        Channel t=s->"terminal "+s, i=s->"inbox "+s;
        for(Notice n:new Notice[]{new Reminder(t),new Digest(i),new Digest(t)})
            System.out.println(n.publish(2));
    }
}
```

```text
terminal due 2
inbox Summary 2 tasks
terminal Summary 2 tasks
```

## Reading the result

The channels return a local delivery record. The example assumes validated counts and fixed English text. Both channels can be reused because they hold no per-message state. In C++ their lifetimes cover all notices. A real asynchronous implementation needs to own queued payloads and release them safely on cancellation.

For a styles and b channels the core implementation count grows roughly with a + b, although there are still a × b pairings to consider during testing. Rendering one message takes time and output space proportional to its length. Creating two hierarchies for a single stable implementation can add unnecessary navigation.

## Interview questions

### Why is this a Bridge rather than an Adapter?

Both sides were designed to evolve independently. An adapter is primarily a translation for an existing incompatible contract.

### How is this related to Strategy?

Both delegate through a collaborator. Strategy isolates a replaceable decision within an algorithm. Bridge models two independently extensible dimensions of a larger abstraction.

### What would break the independence?

A digest that tests whether the channel is an Inbox and calls inbox-specific methods. Add the required capability to an appropriate contract or handle the restriction during composition.

## Revision

Identify the two axes, state the primitive operation connecting them and trace one high-level operation through two different implementations.
