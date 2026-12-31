{"id": "pattern-adapter", "p": "lld", "g": "Design patterns", "title": "Adapter", "level": "Intermediate", "tags": ["Translate a timer without leaking its conventions", "Design patterns"], "prerequisites": "Interfaces and integer division", "related": ["lld-contracts", "dip"], "sources": {"Coder Army · 16 · Adapter": "https://www.youtube.com/watch?v=FV3x69rpwm0", "LLD repository · lecture 16": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2016", "Adapter": "https://refactoring.guru/design-patterns/adapter"}, "date": "2026-12-31"}

## Translate a timer without leaking its conventions

A study dashboard expects a whole number of billable minutes. A legacy timer reports elapsed seconds, with −1 indicating no measurement. The billing rule charges each started minute. If every screen divides by 60, one screen may truncate 61 seconds to one minute while another rounds up. The missing sentinel might even become a genuine zero.

An object Adapter implements the contract the client understands and holds the existing service it needs to translate. It has three responsibilities here. Map the method call, translate the units and preserve the distinction between an absent measurement and a zero duration. The client can accept a future native minute source through the same contract.

An adapter can only bridge compatible meanings. A timer that reports a rounded average across several learners cannot recover one person's exact duration. Clarify sampling, identity and precision before implementing a conversion.

```dot
"Dashboard" -> "Minutes contract" [style=dashed,arrowhead=vee]
"MinuteAdapter" -> "Minutes contract" [arrowhead=empty,style=dashed]
"MinuteAdapter" -> "Legacy timer" [label="seconds()"]
"Legacy timer" -> "Duration or missing" [style=dashed]
```

## Worked example

Zero seconds costs zero. One second and exactly 60 seconds both cost one minute. At 61 seconds the second started minute is chargeable. A missing measurement must remain missing. The familiar ceiling formula adding 59 before division can overflow at a large positive integer. Divide first and then add one only when the remainder is nonzero.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <cassert>
#include <stdexcept>
struct Legacy { int elapsed; int seconds() const { return elapsed; } };
struct Minutes {
    virtual bool read(int& out) const=0;
    virtual ~Minutes()=default;
};
class MinuteAdapter : public Minutes {
    const Legacy& timer;
public:
    explicit MinuteAdapter(const Legacy& t):timer(t) {}
    bool read(int& out) const override {
        int s=timer.seconds();
        if (s==-1) return false;
        if (s<0) throw std::invalid_argument("duration");
        out=s/60+(s%60!=0);
        return true;
    }
};
int main() {
    Legacy timer{0};
    MinuteAdapter source(timer);
    for (int s : {-1,0,1,60,61}) {
        timer.elapsed=s;
        int n=99;
        if (source.read(n)) std::cout << n << "\n";
        else { assert(n==99); std::cout << "missing\n"; }
    }
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.OptionalInt;
public class Plan {
    record Legacy(int elapsed) { int seconds(){ return elapsed; } }
    interface Minutes { OptionalInt read(); }
    record Adapter(Legacy timer) implements Minutes {
        public OptionalInt read(){
            int s=timer.seconds();
            if(s==-1) return OptionalInt.empty();
            if(s<0) throw new IllegalArgumentException("duration");
            return OptionalInt.of(s/60+(s%60==0?0:1));
        }
    }
    public static void main(String[] args) {
        for(int s:new int[]{-1,0,1,60,61}) {
            Minutes source=new Adapter(new Legacy(s));
            var n=source.read();
            System.out.println(n.isPresent()?Integer.toString(n.getAsInt()):"missing");
        }
    }
}
```

```text
missing
0
1
1
2
```

## Reading the result

One method samples the legacy value exactly once. Reading twice for quotient and remainder could observe different times around a minute boundary. Translation uses constant work and storage. The C++ adapter borrows the timer, so it must outlive the adapter. In Java the example wraps a fixed sample. If several threads can write the timer, obtain an atomic or synchronized reading.

An adapter should translate failures into documented outcomes. Here −1 is a legitimate absence and other negatives signal malformed input. Contract tests should compare the native and adapted implementations across the same boundary cases.

## Interview questions

### How does Adapter differ from Decorator?

An adapter changes the contract visible to the client. A decorator retains a contract while layering behavior around another implementation.

### Why use composition instead of deriving from the legacy class?

An object adapter can wrap an existing instance, preserve its lifecycle and work even if the original class cannot be subclassed.

### What if the timer changes to milliseconds?

Select an adapter for the explicit protocol version and retain the target contract. Guessing the unit from value size would confuse long second counts with short millisecond counts.

## Revision

List units, missing values, ownership and errors on both sides. Translate one stable sample and verify the conversion at discontinuities.
