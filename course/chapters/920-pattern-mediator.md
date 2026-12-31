{"id": "pattern-mediator", "p": "lld", "g": "Design patterns", "title": "Mediator", "level": "Intermediate", "tags": ["Coordinate a form without a web of listeners", "Design patterns"], "prerequisites": "Object collaboration and event handlers", "related": ["pattern-observer", "coupling"], "sources": {"Coder Army · 35 · Mediator": "https://www.youtube.com/watch?v=3lGIICzgyQQ", "LLD repository · lecture 35": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2035", "Mediator": "https://refactoring.guru/design-patterns/mediator"}, "date": "2026-12-31"}

## Coordinate a form without a web of listeners

A reminder form has a mode selector, a date field and a save button. The date field enables Save when populated. The mode selector disables the date field for immediate reminders. Selecting Later after clearing the date leaves Save enabled because each control maintains only part of the rule. Adding direct callbacks among all controls makes it hard to see the final decision.

Mediator introduces a coordinator that understands how participants affect one another. Each participant communicates a user event to the coordinator. The coordinator updates the form model and calculates the presentation state in one place. A widget still knows how to display itself. It need not know which other widgets exist.

Keep the coordinator focused on one collaboration. The form mediator should not send notifications, write the database or own every navigation rule in the app. Reuse the scheduling policy at the actual save boundary because the visible form can be stale.

```dot
"Mode selector" -> "Form mediator" [label="mode changed"]
"Date field" -> "Form mediator" [label="date changed"]
"Form mediator" -> "Date enabled" [label="later"]
"Form mediator" -> "Save enabled" [label="immediate or valid date"]
```

## Worked example

Assume today is day 5. Initially Immediate needs no date. Selecting Later requires a date after day 5. Entering 5 is insufficient and entering 8 enables Save. Switching back to Immediate disables the date field, preserves the draft date and keeps Save enabled. The user can return to Later without retyping.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <cassert>
struct Field { int day=0; bool enabled=false; };
struct Button { bool enabled=false; };
class Form {
    Field& date;
    Button& save;
    bool later=false;
    int today;
    void sync(){
        date.enabled=later;
        save.enabled=!later || date.day>today;
    }
public:
    Form(Field& f,Button& b,int now):date(f),save(b),today(now){ sync(); }
    void mode(bool deferred){ later=deferred; sync(); }
    void enter(int n){ if(date.enabled) date.day=n; sync(); }
};
int main(){
    Field date; Button save; Form f(date,save,5);
    auto show=[&]{ std::cout << date.enabled << save.enabled << "\n"; };
    show(); f.mode(true); show(); f.enter(5); show();
    f.enter(8); show(); f.mode(false); show();
    f.mode(true);
    assert(date.day==8 && save.enabled);
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
public class Plan {
    static class Field { int day; boolean enabled; }
    static class Button { boolean enabled; }
    static class Form {
        final Field date=new Field();
        final Button save=new Button();
        final int today;
        boolean later;
        Form(int n){ today=n; sync(); }
        void sync(){ date.enabled=later; save.enabled=!later || date.day>today; }
        void mode(boolean value){ later=value; sync(); }
        void enter(int n){ if(date.enabled) date.day=n; sync(); }
        void show(){ System.out.println((date.enabled?"1":"0")+(save.enabled?"1":"0")); }
    }
    public static void main(String[] args){
        Form f=new Form(5);
        f.show(); f.mode(true); f.show(); f.enter(5); f.show();
        f.enter(8); f.show(); f.mode(false); f.show();
        f.mode(true);
        assert f.date.day==8 && f.save.enabled;
    }
}
```

```text
01
10
10
11
01
```

## Reading the result

Each printed pair represents date-enabled followed by save-enabled. The 10 state explicitly permits typing the missing date while forbidding submission. Each event takes constant work with three controls. A larger form should update only dependencies affected by an event if recomputing every widget is expensive.

These lightweight fields have no automatic callbacks. In a UI toolkit, setting a widget value may fire a second change event. Distinguish user input from rendering, update only changed properties and dispatch on the UI thread. A time-sensitive form also needs to refresh when the day changes.

## Interview questions

### How is this different from Observer?

Observer defines who receives a notification. Mediator decides how multiple participants should coordinate after that notification. A mediator may subscribe to controls using Observer.

### Why retain a disabled date?

It preserves the user's draft on toggling modes. Serialization must still omit the date when saving an immediate reminder or the receiver may misinterpret it.

### How would you prevent a giant coordinator?

Keep one mediator per cohesive interaction, move reusable business decisions into independent policy functions and communicate completed outcomes across boundaries instead of exposing internal controls.

## Revision

Centralize cross-control decisions, keep component details local and trace an event sequence that previously left the form inconsistent.
