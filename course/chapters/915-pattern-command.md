{"id": "pattern-command", "p": "lld", "g": "Design patterns", "title": "Command", "level": "Intermediate", "tags": ["Undo the exact edit that actually ran", "Design patterns"], "prerequisites": "Collections and state changes", "related": ["lld-state", "lld-copy"], "sources": {"Coder Army · 15 · Command": "https://www.youtube.com/watch?v=cnQZsN0jxEY", "LLD repository · lecture 15": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2015", "Command": "https://refactoring.guru/design-patterns/command"}, "date": "2026-12-31"}

## Undo the exact edit that actually ran

A toolbar button, a keyboard shortcut and a menu entry all append text to a note. Duplicating the edit in each input handler gives three implementations of the same validation and three places to update history. Capturing only a label such as Delete is insufficient to restore the content that was removed.

Command turns a request into an object. A client builds it with parameters. An invoker decides when to execute it and owns its history. A receiver performs the domain mutation. A concrete command can capture enough state to reverse a successful mutation. This separates the source of an action from its scheduling and undo policy.

For a single-user append-only editor, the previous text length is enough if every edit goes through the same history and undo is last-in first-out. An empty append has no effect and should not occupy a history slot. A later deletion or concurrent edit would invalidate that simple inverse.

```dot
"Toolbar or shortcut" -> "History · invoker"
"History · invoker" -> "Append command" [label="execute / undo"]
"Append command" -> "Document" [label="append / truncate"]
"History · invoker" -> "Successful command stack"
```

## Worked example

Begin with CS. Append a space and OS, creating CS OS. The stored previous length is 2. A second command appends ! and remembers 5. Undo restores lengths 5 and then 2. Undo on an empty stack returns false. The earlier command cannot run its inverse until the later one has been undone.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <cassert>
#include <utility>
#include <iostream>
#include <string>
#include <vector>
struct Append {
    std::string suffix;
    std::size_t before;
    void execute(std::string& text){ before=text.size(); text+=suffix; }
    void undo(std::string& text) const { text.resize(before); }
};
class Editor {
    std::string text="CS";
    std::vector<Append> history;
public:
    void append(std::string s){
        if(s.empty()) return;
        history.push_back({std::move(s),0});
        try { history.back().execute(text); }
        catch(...) { history.pop_back(); throw; }
    }
    bool undo(){
        if(history.empty()) return false;
        history.back().undo(text);
        history.pop_back();
        return true;
    }
    const std::string& value() const { return text; }
};
int main(){
    Editor e;
    e.append(" OS"); e.append(""); e.append("!");
    std::cout << e.value() << "\n";
    while(e.undo()) std::cout << e.value() << "\n";
    assert(!e.undo() && e.value()=="CS");
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.ArrayDeque;
public class Plan {
    record Append(String suffix,int before) {
        void execute(StringBuilder b){ b.append(suffix); }
        void undo(StringBuilder b){ b.setLength(before); }
    }
    static class Editor {
        private final StringBuilder text=new StringBuilder("CS");
        private final ArrayDeque<Append> history=new ArrayDeque<>();
        void append(String s){
            if(s.isEmpty()) return;
            var action=new Append(s,text.length());
            action.execute(text); history.push(action);
        }
        boolean undo(){
            if(history.isEmpty()) return false;
            history.pop().undo(text); return true;
        }
        String value(){return text.toString();}
    }
    public static void main(String[] args){
        Editor e=new Editor();
        e.append(" OS"); e.append(""); e.append("!");
        System.out.println(e.value());
        while(e.undo()) System.out.println(e.value());
        assert !e.undo() && e.value().equals("CS");
    }
}
```

```text
CS OS!
CS OS
CS
```

## Reading the result

The concrete stack avoids an interface until another kind of edit exists. Introduce a common command interface for mixed actions and keep receiver access controlled. Appending k characters costs amortized O(k) work with occasional reallocation. History retains suffixes and a length per edit. If redo is unnecessary a compact append-only history can keep just the lengths. Printing text incurs its own linear cost.

The examples assume normal memory availability and serialized editing. The C++ code removes a pending entry if append throws. Neither version persists across crashes. A collaborative document requires revision-aware operations because removing the last characters could erase another author's contribution.

## Interview questions

### How does a command differ from a callback?

A callback may implement a simple command. A named command object adds a natural place for parameters, validation, inverse data and execution identity.

### How would redo work?

Move an undone command to a redo stack. Reapply it against the expected document version and clear the redo branch after a new unrelated edit.

### Can a sent notification be undone this way?

Removing a history entry cannot retract a message already read. Define a compensating action such as a correction and distinguish it from reversible local mutation.

## Revision

Record the request, the state needed to reverse it and the moment it becomes eligible for history. Protect the ordering assumption behind undo.
