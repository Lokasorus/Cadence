{"id": "mc-snakes", "p": "lld", "g": "Machine coding", "title": "Snakes and ladders", "level": "Intermediate", "tags": ["Separate the board rules from the source of rolls", "Machine coding"], "prerequisites": "Maps, arrays and deterministic tests", "related": ["pattern-state", "uml-state"], "sources": {"Design Snake and Ladder Game using OOPs in Low Level Design - GeeksforGeeks": "https://www.geeksforgeeks.org/system-design/design-snake-and-ladder-game-using-python-oops/", "Coder Army · Snake Ladder": "https://www.youtube.com/watch?v=1NJB54UB8nE", "LLD repository · lecture 34": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2034"}, "date": "2026-12-31"}

## Separate the board rules from the source of rolls

A board game is hard to test when rolling, drawing, moving and declaring a winner happen inside one interactive loop. A bug near the finish might appear once in hundreds of random runs. Model one turn as an operation receiving an already generated roll. A random die and a recorded test sequence can then drive the same engine.

Use two players, squares 1 through 15 and an initial position of zero. A move advances by one through six. A move past the finish leaves the player in place and consumes the turn. Landing at the start of a ladder or snake applies exactly one jump. The start of a jump cannot be the finish. There is no extra turn for a six. The first exact arrival at 15 ends the game.

Keep the board separate from positions. The board defines a mapping from landing square to destination. The game owns whose turn it is, each position and whether a winner exists. A move after victory must fail without changing either position.

```dot
"Roll for active player" -> "Candidate within board?"
"Candidate within board?" -> "Stay in place" [label="no"]
"Candidate within board?" -> "Apply one jump if present" [label="yes"]
"Apply one jump if present" -> "At finish?"
"At finish?" -> "Record winner" [label="yes"]
"At finish?" -> "Next player" [label="no"]
"Stay in place" -> "Next player"
```

## Worked example

A ladder joins 3 to 10 and a snake joins 12 to 5. A rolls 3 and reaches 10. B rolls 6 and reaches 6. A rolls 2 and slides to 5. B rolls 4 and reaches 10. A rolls 6 to reach 11. B rolls 6 and overshoots, remaining at 10. A rolls 4 to reach 15. The trace deliberately covers both jump directions and a lost turn.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <map>
#include <iostream>
#include <stdexcept>
#include <cassert>
class Board {
    const std::map<int,int> jumps{{3,10},{12,5}};
public:
    int land(int position,int roll) const {
        int next=position+roll;
        if(next>15) return position;
        auto it=jumps.find(next);
        return it==jumps.end()?next:it->second;
    }
};
class Game {
    Board board;
    int pos[2]{},turn=0;
    bool done=false;
public:
    bool step(int roll){
        if(done || roll<1 || roll>6) return false;
        int& p=pos[turn];
        p=board.land(p,roll);
        std::cout << (turn?"B":"A") << " " << p << "\n";
        done=p==15;
        if(!done) turn=1-turn;
        return true;
    }
};
int main(){
    Game game;
    assert(!game.step(0));
    for(int r:{3,6,2,4,6,6,4}){
        bool ok=game.step(r); assert(ok);
    }
    assert(!game.step(1));
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.Map;
public class Plan {
    static final Map<Integer,Integer> jumps=Map.of(3,10,12,5);
    final int[] pos=new int[2];
    int turn;
    boolean done;
    int land(int start,int roll){
        int n=start+roll;
        return n>15?start:jumps.getOrDefault(n,n);
    }
    boolean step(int roll){
        if(done || roll<1 || roll>6) return false;
        pos[turn]=land(pos[turn],roll);
        System.out.println((turn==0?"A ":"B ")+pos[turn]);
        done=pos[turn]==15;
        if(!done) turn=1-turn;
        return true;
    }
    public static void main(String[] args){
        Plan g=new Plan();
        assert !g.step(0);
        for(int n:new int[]{3,6,2,4,6,6,4}){
            boolean ok=g.step(n); assert ok;
        }
        assert !g.step(1);
    }
}
```

```text
A 10
B 6
A 5
B 10
A 11
B 10
A 15
```

## Reading the result

The game validates the roll before reading the board. The winner retains the active index because there is no next turn. A C++ tree lookup costs O(log j) for j jumps. A board-size array can provide constant direct lookup at the cost of one slot per square. With p players, storage is O(p+j). A simulation driver should bound the number of turns because some boards or roll sequences may never reach the finish.

A configurable board needs validation for endpoints, repeated origins and illegal jumps from the finish. If jumps can chain, detect cycles before playing. In a networked session serialize moves by game ID, validate the actor and store a turn sequence number so a duplicate request cannot count as another roll.

## Interview questions

### Why supply the roll as an input?

It makes the transition deterministic, allows exact replay and lets a trusted game service supply randomness when players must not choose their own rolls.

### How do you add a bonus turn on six?

Make the next-player operation depend on the roll and whether the game ended. Specify whether an overshooting six also earns another turn and test both cases.

### Can this move model help find a shortest winning path?

Treat each square as a vertex and each legal roll followed by its jump as an edge. Breadth-first search gives the fewest moves for one player with chosen rolls. That is different from expected moves with a random die.

## Revision

Fix the rule variants first. Separate a deterministic board transition from turn order, randomness, storage and display.
