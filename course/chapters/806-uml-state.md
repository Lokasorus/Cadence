{"id": "uml-state", "p": "lld", "g": "UML", "title": "State", "level": "Intermediate", "tags": ["Make impossible book transitions visible", "UML"], "prerequisites": "Enums, preconditions and method calls", "related": ["uml-activity", "lld-state"], "sources": {"About the Unified Modeling Language Specification Version 2.5.1": "https://www.omg.org/spec/UML/2.5.1/", "Unified Modeling Language (UML) Diagrams - GeeksforGeeks": "https://www.geeksforgeeks.org/system-design/unified-modeling-language-uml-introduction/"}, "date": "2026-12-31"}

## Make impossible book transitions visible

A copy can appear on a shelf, be held for a member, leave on loan or wait for inspection. Four independent flags permit sixteen combinations. Many combinations, such as on shelf and on loan at once, have no meaning here. A state machine gives one name to each mutually exclusive situation and defines how events can change it.

A state represents a lasting condition. A transition connects a source to a target and can carry a trigger, a guard in square brackets and an effect after a slash. A guard asks whether the transition is allowed without changing the object. An effect performs the work on the accepted path. The initial pseudostate selects the starting condition.

The model below has no final state because a physical copy can be loaned repeatedly. A future retirement event might end that lifecycle. The return action moves the copy to inspection. The activity in the preceding chapter explains how a separate workflow could establish clearance for reshelving.

```dot
graph [ranksep=.6]
i [shape=circle,label="",width=.16,fixedsize=true,style=filled,fillcolor="#493683"]
i -> Shelf
Shelf -> Held [label="reserve / remember member"]
Held -> Shelf [label="cancel [owner]"]
Held -> Loaned [label="collect [owner]"]
Loaned -> Inspection [label="return"]
Inspection -> Shelf [label="clear"]
```

## Worked example

Member 7 reserves a shelf copy. Member 8 attempts to collect it and fails the owner guard. The machine must preserve both the Held state and the stored member. Member 7 collects it. A premature clear now fails because only Inspection accepts that event. After return and clearance the owner is cleared and another reservation may begin.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <cassert>
#include <string>
enum class State { Shelf,Held,Loaned,Inspection };
enum class Event { Reserve,Cancel,Collect,Return,Clear };
class Copy {
    State state=State::Shelf;
    int member=0;
public:
    bool apply(Event event,int actor=0) {
        if (state==State::Shelf && event==Event::Reserve && actor>0) {
            member=actor; state=State::Held;
        } else if (state==State::Held && actor==member && event==Event::Cancel) {
            state=State::Shelf; member=0;
        } else if (state==State::Held && actor==member && event==Event::Collect) {
            state=State::Loaned;
        } else if (state==State::Loaned && event==Event::Return) {
            state=State::Inspection; member=0;
        } else if (state==State::Inspection && event==Event::Clear) {
            state=State::Shelf;
        } else return false;
        return true;
    }
    void show() const {
        const char* names[]={"Shelf","Held","Loaned","Inspection"};
        std::cout << names[static_cast<int>(state)] << " " << member << "\n";
    }
};
int main() {
    Copy c;
    auto step=[&](Event e,int id,bool expected) {
        bool ok=c.apply(e,id);
        assert(ok==expected);
        c.show();
    };
    step(Event::Reserve,7,true); step(Event::Collect,8,false);
    step(Event::Collect,7,true); step(Event::Clear,0,false);
    step(Event::Return,0,true); step(Event::Clear,0,true);
    step(Event::Reserve,8,true); step(Event::Cancel,8,true);
}
```

```text
Held 7
Held 7
Loaned 7
Loaned 7
Inspection 0
Shelf 0
Held 8
Shelf 0
```

## Reading the result

Unlisted event and state pairs return false. A rejection changes nothing. That behavior is an application choice and should be written down because silently ignoring an event and signaling an error are observably different. The actor argument is an already validated member ID for reservation operations. Staff permissions for clearing and returning are outside this local machine.

Each transition is constant work for four states. Large machines may be clearer as a table of source, event, guard and effect. For persistent use, check the expected version when saving a transition. Two workers reading Shelf must not both commit successful holds. Store any follow-up work with the accepted transition.

## Interview questions

### How does a state diagram differ from an activity diagram?

A state machine answers which events one object accepts in its current condition. An activity diagram follows work that may cross several objects or run concurrently.

### Can all flags be replaced by one enum?

Only mutually exclusive conditions belong on that axis. An independent property such as a missing cover may deserve its own field or orthogonal region.

### How would you test coverage beyond the happy path?

Enumerate each reachable state and event pair. Exercise both outcomes of each guard, check rejected calls preserve all fields and verify that cycles return to a clean starting state.

## Revision

Choose a lifecycle owner, name lasting states and specify each event, guard and effect. Include illegal sequences and the recovery path in the tests.
