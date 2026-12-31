{"id": "mc-tictactoe", "p": "lld", "g": "Machine coding", "title": "Tic-tac-toe", "level": "Intermediate", "tags": ["Check a winning line without scanning every square", "Machine coding"], "prerequisites": "Matrices, turns and invariants", "related": ["pattern-state", "mc-snakes"], "sources": {"Tic Tac Toe: Low Level Design - GeeksforGeeks": "https://www.geeksforgeeks.org/system-design/low-level-design-of-tic-tac-toe-system-design/", "Coder Army · Tic Tac Toe": "https://www.youtube.com/watch?v=BGFzYjGtRP4", "LLD repository · lecture 33": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2033"}, "date": "2026-12-31"}

## Check a winning line without scanning every square

Two people alternate on an n by n board. A legal move marks one empty square and a win requires an entire row, column or one of the two full diagonals. Rescanning the board after each move is simple for three squares per side. With a larger board an interviewer may ask which pieces of information actually change.

A single move affects one row and one column. It may also touch either diagonal, or both when the square is the center of an odd-sized board. Map X to +1 and O to −1. A line of n legal squares sums to n only if every square contains X. Likewise a sum of −n implies all O. Updating these counters makes win detection constant time.

## Keep the board as well

Counters cannot tell whether a particular square is occupied. Omitting the grid would allow the same player to increase a row total repeatedly by reusing one square. Store the grid for legality, the counters for speed, a move count for the draw condition and the current player for turn enforcement. Apply every validation before changing any of those values.

```dot
"Coordinates and current player" -> "In bounds, empty and active?"
"In bounds, empty and active?" -> "Reject unchanged" [label="no"]
"In bounds, empty and active?" -> "Mark cell and update lines" [label="yes"]
"Mark cell and update lines" -> "A line reaches ±n?"
"A line reaches ±n?" -> "Win" [label="yes"]
"A line reaches ±n?" -> "Full board or next turn" [label="no"]
```

## Worked example

Play X at (0,0), O at (0,1), X at (1,1), O at (2,1) and X at (2,2). The main diagonal counter advances from 1 to 2 to 3. An attempted second move on (0,0) after the first must consume no turn. At the center the code updates both diagonals independently. Using an else-if there would miss one winning possibility.

The examples use zero-based coordinates. The client drives the current turn, so an API exposed to two remote players would also have to check the authenticated actor. A board is limited to 100 squares per side for this exercise.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <vector>
#include <string>
#include <iostream>
#include <cassert>
#include <stdexcept>
using namespace std;
class Game {
    int n,turn=1,d1=0,d2=0,count=0;
    vector<int> board,rows,cols;
    bool done=false;
public:
    explicit Game(int size):n(size){
        if(n<1 || n>100) throw invalid_argument("size");
        board.resize(n*n); rows.resize(n); cols.resize(n);
    }
    string play(int r,int c){
        if(done || r<0 || c<0 || r>=n || c>=n || board[r*n+c]) return "reject";
        board[r*n+c]=turn; ++count;
        rows[r]+=turn; cols[c]+=turn;
        if(r==c) d1+=turn;
        if(r+c==n-1) d2+=turn;
        int goal=n*turn;
        if(rows[r]==goal || cols[c]==goal || d1==goal || d2==goal){
            done=true; return turn==1?"X":"O";
        }
        if(count==n*n){done=true; return "draw";}
        turn=-turn; return "next";
    }
};
int main(){
    Game g(3);
    int moves[][2]={{0,0},{0,0},{0,1},{1,1},{2,1},{2,2},{1,2}};
    for(auto& m:moves) cout << g.play(m[0],m[1]) << "\n";
    Game single(1);
    assert(single.play(0,0)=="X");
    Game draw(3);
    string result;
    for(int k:{0,1,2,4,3,5,7,6,8}) result=draw.play(k/3,k%3);
    assert(result=="draw");
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
public class Plan {
    final int n;
    final int[] board,rows,cols;
    int turn=1,d1,d2,count;
    boolean done;
    Plan(int size){
        if(size<1 || size>100) throw new IllegalArgumentException();
        n=size; board=new int[n*n]; rows=new int[n]; cols=new int[n];
    }
    String play(int r,int c){
        if(done || r<0 || c<0 || r>=n || c>=n || board[r*n+c]!=0) return "reject";
        board[r*n+c]=turn; count++;
        rows[r]+=turn; cols[c]+=turn;
        if(r==c) d1+=turn;
        if(r+c==n-1) d2+=turn;
        int goal=n*turn;
        if(rows[r]==goal || cols[c]==goal || d1==goal || d2==goal){
            done=true; return turn==1?"X":"O";
        }
        if(count==n*n){done=true; return "draw";}
        turn=-turn; return "next";
    }
    public static void main(String[] args){
        Plan g=new Plan(3);
        for(int k:new int[]{0,0,1,4,7,8,5}) System.out.println(g.play(k/3,k%3));
        assert new Plan(1).play(0,0).equals("X");
        var draw=new Plan(3);
        String last="";
        for(int k:new int[]{0,1,2,4,3,5,7,6,8}) last=draw.play(k/3,k%3);
        assert last.equals("draw");
    }
}
```

```text
next
reject
next
next
next
X
reject
```

## Reading the result

Checking for a win before a draw matters on the final square. The one-cell board makes that boundary unavoidable. The last move in the main trace is refused because a winner has already been recorded. The separate draw fixture fills the board with every full line containing both symbols.

Construction costs O(n²) for the board and O(n) for the side counters. Each move takes constant work. If the board is sparse and large, occupied coordinates can live in a map. For network play, serialize transitions per game and condition writes on the expected turn number so an old retry cannot make a new move.

## Interview questions

### Would the same sums work for four consecutive marks on a larger board?

No. A line total cannot identify a contiguous run. Scan outward along the four axes from the last move or store additional segment information.

### How could you test the optimized implementation?

Generate legal move sequences, compare the result after every step with a simple full-board scanner and include occupied cells, corners, both diagonals and draws.

### What must Undo restore?

Clear the last square, reverse all counters it contributed to, restore the turn, decrement the move count and reverse terminal status. Store the accepted move history so rejected requests never enter undo.

## Revision

Derive counters from the last legal move. Preserve occupancy for validation, update both diagonals when applicable and prioritize a win over a full-board draw.
