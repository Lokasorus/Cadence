{"id": "pattern-state", "p": "lld", "g": "Design patterns", "title": "State", "level": "Intermediate", "tags": ["Move playback decisions into the current mode", "Design patterns"], "prerequisites": "Finite-state diagrams and composition", "related": ["uml-state", "strategy"], "sources": {"Coder Army · 32 · State": "https://www.youtube.com/watch?v=bJPmvie_p4w", "LLD repository · lecture 32": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2032", "State": "https://refactoring.guru/design-patterns/state"}, "date": "2026-12-31"}

## Move playback decisions into the current mode

An audio lesson supports Play, Pause and Stop. The first implementation uses a switch inside each button handler. Adding a buffering mode means finding every switch and checking whether the new mode can accept each event. Behavior belonging to one mode is scattered across the program.

State delegates event handling to an object representing the current mode. The context keeps long-lived information, such as the current track. State implementations decide the next mode for a particular event. Separating the transition calculation from assigning the result makes it easier to reject a transition without destroying an active handler halfway through its own call.

This is an implementation technique. The UML state machine describes legal traces independently of whether they are coded with an enum, a table or collaborating objects. A table may be clearer for a small machine. State objects earn their complexity when each mode also owns nontrivial behavior such as starting a decoder or suspending a timer.

```dot
"Stopped" -> "Playing" [label="play"]
"Playing" -> "Paused" [label="pause"]
"Paused" -> "Playing" [label="play"]
"Playing" -> "Stopped" [label="stop"]
"Paused" -> "Stopped" [label="stop"]
```

## Worked example

Begin stopped. Pause is invalid and leaves the mode unchanged. Play enters Playing. Pause enters Paused. Play resumes and Stop ends playback. The trace includes the rejected request so the example tests the transition policy in addition to the names of the successful states.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <cassert>
enum class Event { Play, Pause, Stop };
struct Mode {
    virtual const Mode* next(Event e) const=0;
    virtual const char* name() const=0;
    virtual ~Mode()=default;
};
struct Stopped : Mode {
    const Mode* next(Event) const override;
    const char* name() const override { return "stopped"; }
};
struct Playing : Mode {
    const Mode* next(Event) const override;
    const char* name() const override { return "playing"; }
};
struct Paused : Mode {
    const Mode* next(Event) const override;
    const char* name() const override { return "paused"; }
};
const Stopped stopped{};
const Playing playing{};
const Paused paused{};
const Mode* Stopped::next(Event e) const {
    return e==Event::Play ? &playing : nullptr;
}
const Mode* Playing::next(Event e) const {
    if(e==Event::Pause) return &paused;
    return e==Event::Stop ? &stopped : nullptr;
}
const Mode* Paused::next(Event e) const {
    if(e==Event::Play) return &playing;
    return e==Event::Stop ? &stopped : nullptr;
}
class Player {
    const Mode* mode=&stopped;
public:
    void apply(Event e){
        auto next=mode->next(e);
        if(next) mode=next;
        std::cout << (next?"ok ":"reject ") << mode->name() << "\n";
    }
    bool idle() const { return mode==&stopped; }
};
int main(){
    Player p;
    for(auto e:{Event::Pause,Event::Play,Event::Pause,Event::Play,Event::Stop})
        p.apply(e);
    assert(p.idle());
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
public class Plan {
    enum Event { PLAY, PAUSE, STOP }
    enum Mode {
        STOPPED { Mode next(Event e){ return e==Event.PLAY?PLAYING:null; } },
        PLAYING { Mode next(Event e){
            return e==Event.PAUSE?PAUSED:e==Event.STOP?STOPPED:null;
        }},
        PAUSED { Mode next(Event e){
            return e==Event.PLAY?PLAYING:e==Event.STOP?STOPPED:null;
        }};
        abstract Mode next(Event e);
    }
    private Mode mode=Mode.STOPPED;
    void apply(Event e){
        var next=mode.next(e);
        if(next!=null) mode=next;
        System.out.println((next==null?"reject ":"ok ")+mode.name().toLowerCase(java.util.Locale.ROOT));
    }
    public static void main(String[] args){
        Plan p=new Plan();
        for(Event e:new Event[]{Event.PAUSE,Event.PLAY,Event.PAUSE,Event.PLAY,Event.STOP})
            p.apply(e);
        assert p.mode==Mode.STOPPED;
    }
}
```

```text
reject stopped
ok playing
ok paused
ok playing
ok stopped
```

## Reading the result

Every player stores its own current mode. Stateless handlers can be shared. Saving a playback position inside a shared Paused object would mix two players, so it belongs in the context. Each transition takes constant work and no allocation in this implementation. The trace models control only and produces no audio.

In a real player a decoder may signal readiness after a stop. Tag asynchronous work with a playback generation and ignore responses for obsolete generations. Serialize state changes on one event loop. A successful transition should describe whether an operation has begun or has actually completed.

## Interview questions

### What separates State from Strategy?

Strategies are interchangeable approaches often chosen by a client. A state represents a lifecycle condition that can change in response to the context's own events.

### Where should transitions live?

State-specific handlers keep behavior together. A central table can make a complicated graph easier to audit. Avoid two independently maintained sources of transition truth.

### How would you add buffering safely?

Define legal actions during buffering, especially stop and cancellation. Associate completion with the exact request and test a late ready event after the player has stopped.

## Revision

Keep per-instance data on the context, delegate mode-specific behavior and test a complete event trace including invalid and delayed events.
