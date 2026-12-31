{"id": "pattern-memento", "p": "lld", "g": "Design patterns", "title": "Memento", "level": "Intermediate", "tags": ["Restore a draft without exposing its private representation", "Design patterns"], "prerequisites": "Object encapsulation and snapshots", "related": ["pattern-command", "lld-copy"], "sources": {"Coder Army · 39 · Memento": "https://www.youtube.com/watch?v=p8-ile_nWnY", "LLD repository · lecture 39": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2039", "Memento": "https://refactoring.guru/design-patterns/memento"}, "date": "2026-12-31"}

## Restore a draft without exposing its private representation

A note editor supports named checkpoints and a Restore action. A first implementation lets a history panel copy the editor's internal fields and write them back later. When selection position becomes part of a valid draft, older restore paths forget it. The panel now needs to know every detail of the editor's invariant.

Memento divides the roles. The originator knows how to capture and restore its state. A memento carries an immutable snapshot. A caretaker decides when to save or restore but does not interpret the snapshot's private contents. The design is useful when reversing every individual command would be awkward, such as restoring a document and its cursor together.

The invariant here requires the cursor to lie between zero and the text length. Store both as one snapshot. Reject invalid edits before changing either field. Restore only into the document that produced the snapshot. The example uses an explicit document ID and assumes IDs are stable and unique within the session.

```dot
"History · caretaker" -> "Editor" [label="request checkpoint"]
"Editor" -> "Snapshot" [label="capture text and cursor"]
"History · caretaker" -> "Snapshot" [style=dashed,label="retain opaque value"]
"Snapshot" -> "Editor" [label="restore together"]
```

## Worked example

Editor 7 contains Trees with its cursor at position 2. Capture a checkpoint. Replace the text with Graphs and move the cursor to 6. Restoring the checkpoint should return both the earlier text and position 2. Restoring position 6 into Trees would be invalid. Editor 8 must refuse the checkpoint even though the cursor and text would fit.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <string>
#include <cassert>
#include <stdexcept>
#include <vector>
class Editor {
    const int id;
    std::string text;
    std::size_t cursor=0;
public:
    class Snapshot {
        friend class Editor;
        int owner;
        std::string body;
        std::size_t pos;
        Snapshot(int n,std::string t,std::size_t p):owner(n),body(t),pos(p) {}
    };
    explicit Editor(int n):id(n) {}
    void edit(std::string t,std::size_t p){
        if(p>t.size()) throw std::out_of_range("cursor");
        text.swap(t); cursor=p;
    }
    Snapshot save() const { return Snapshot(id,text,cursor); }
    bool restore(const Snapshot& s){
        if(s.owner!=id) return false;
        edit(s.body,s.pos); return true;
    }
    void show() const { std::cout << text << " " << cursor << "\n"; }
};
int main(){
    Editor a(7), b(8);
    std::vector<Editor::Snapshot> history;
    a.edit("Trees",2); history.push_back(a.save());
    a.edit("Graphs",6); a.show();
    bool ok=a.restore(history.back()); a.show();
    assert(ok && !b.restore(history.back()));
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.ArrayDeque;
public class Plan {
    static final class Editor {
        private final int id;
        private String text="";
        private int cursor;
        Editor(int id){this.id=id;}
        static final class Snapshot {
            private final int owner,pos;
            private final String body;
            private Snapshot(int id,String t,int p){owner=id; body=t; pos=p;}
        }
        void edit(String t,int p){
            if(p<0 || p>t.length()) throw new IllegalArgumentException();
            text=t; cursor=p;
        }
        Snapshot save(){return new Snapshot(id,text,cursor);}
        boolean restore(Snapshot s){
            if(id!=s.owner) return false;
            edit(s.body,s.pos); return true;
        }
        void show(){System.out.println(text+" "+cursor);}
    }
    public static void main(String[] args){
        var a=new Editor(7); var b=new Editor(8);
        var history=new ArrayDeque<Editor.Snapshot>();
        a.edit("Trees",2); history.push(a.save());
        a.edit("Graphs",6); a.show();
        boolean ok=a.restore(history.peek()); a.show();
        assert ok && !b.restore(history.peek());
    }
}
```

```text
Graphs 6
Trees 2
```

## Reading the result

The caretaker never reconstructs a text-cursor pair. In the C++ version copying text costs O(n) per checkpoint. Java can retain a reference to an immutable string, but old versions keep their text alive. With h unrelated versions of length n the retained text can approach O(hn). Bound history by bytes or use persistent data structures. The ASCII fixture avoids differences between C++ byte offsets and Java UTF-16 positions.

Keep snapshots of one logical operation consistent if edits happen concurrently. An external restore may require an edit-version check so it cannot accidentally discard a remote user's newer work. If snapshots are persisted, store a schema version and define migration and retention policies.

## Interview questions

### Why hide the snapshot's fields?

Only the editor knows which combinations form valid state. If external code mutates a snapshot independently, restoring it can violate the editor's invariants.

### How does this compare with Command undo?

A command can save just the data needed for an inverse change. A memento records a prior state. A command may capture a memento when deriving an inverse is expensive or unreliable.

### Does restoring a snapshot roll back external effects?

No. A restored document cannot retract a published email or a charge. Treat those effects separately and record compensating actions when necessary.

## Revision

Capture a consistent unit of state, keep the caretaker independent of representation and bound the lifetime and cost of historical versions.
