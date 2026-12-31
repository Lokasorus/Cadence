{"id": "mc-chess", "p": "lld", "g": "Machine coding", "title": "Chess", "level": "Advanced", "tags": ["Separate movement geometry from a legal chess move", "Machine coding"], "prerequisites": "Coordinate arithmetic, recursion and value copies", "related": ["mc-tictactoe", "pattern-prototype"], "sources": {"LLD repository · lecture 37": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2037", "Coder Army · Chess": "https://www.youtube.com/watch?v=eULHvaMZUks", "FIDE · Laws of Chess": "https://handbook.fide.com/chapter/E012023", "Chess · move generation test": "https://chessbio.com/term/perft"}, "date": "2026-12-31"}

## Separate movement geometry from a legal chess move

A rook moves along a file. Suppose that rook is the only piece between its own king and an enemy rook. Moving it sideways follows the rook's movement rule and still loses the game engine's most important invariant. A legal move must leave the moving side's king safe. A collection of piece classes that only check geometry is therefore incomplete.

## Scope and representation

Build a two-player rules engine that accepts a proposed move, returns a new position on success, generates legal replies and distinguishes checkmate from stalemate. Include castling, en passant and all four promotions. There is no search opponent, graphical board or tournament clock. Draw claims, repetition, the move-count rules and dead-position adjudication would require additional adjudication logic. The move generator deliberately continues through positions eligible for a draw claim.

Number squares from a1 = 0 through h8 = 63. File is index modulo eight, rank is integer division by eight. Uppercase pieces are white. A dot is empty. The side to move, castling permissions and one optional en passant target accompany the board. A photograph of piece locations alone cannot say whether a king has moved before. Four permission bits distinguish white short, white long, black short and black long castling.

## Make one transition authoritative

First reject a wrong side, friendly destination or attempt to capture a king. Check piece geometry and blocking squares. Pawn attacks differ from pawn advances. A king may not castle out of check or cross an attacked square. Apply a candidate to a private copy, including the rook or captured pawn when appropriate. Then test king safety on the resulting occupancy. This last check catches a discovered attack after an en passant capture.

The attack query uses geometry directly. Asking whether the opponent has a legal capture by recursively validating moves would lead back into king-safety checks. Even a pinned piece can attack a square under the chess rules. That is another reason to keep the attack query separate.

```dot
"Move and position" -> "Geometry and occupancy"
"Geometry and occupancy" -> "Special move conditions"
"Special move conditions" -> "Apply to a copy"
"Apply to a copy" -> "Own king attacked?"
"Own king attacked?" -> "Reject, retain parent" [label="yes"]
"Own king attacked?" -> "Update rights and switch side" [label="no"]
"Update rights and switch side" -> "Generate replies"
```

## Worked example

From the initial position, each of eight white pawns has two choices and the two knights have four moves together. There are 20 legal first moves. At depth two the count is 400. At depth three it is 8,902. A perft test counts move sequences at a fixed depth, not distinct resulting boards. At depth zero the empty suffix contributes one.

For a separate terminal test play f2–f3, e7–e5, g2–g4 and d8–h4. The black queen checks the white king and there is no legal reply. Stalemate also has no legal reply but the king is safe. The test constructs that case with the black king on a8, white king on c6 and white queen on b6.

The smaller fixtures assume a valid starting position. They manually supply the side and rights. The program accepts square indices, with the optional uppercase promotion choice Q, R, B or N. Move generation tries every choice on the final rank.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <algorithm>
#include <utility>
#include <cassert>
#include <cctype>
#include <cstdlib>
#include <iostream>
#include <string>
using namespace std;
struct Position {
    string b="RNBQKBNRPPPPPPPP"+string(32,'.')+"pppppppprnbqkbnr";
    bool white=true;
    int rights=15, ep=-1;
};
bool light(char p){ return p>='A' && p<='Z'; }
int sign(int n){return (n>0)-(n<0);}
bool geometry(const string& b,int f,int t){
    if(f==t) return false;
    int dx=t%8-f%8, dy=t/8-f/8, x=abs(dx), y=abs(dy);
    char p=toupper(b[f]);
    if(p=='P') return x==1 && dy==(light(b[f])?1:-1);
    if(p=='N') return x*y==2;
    if(p=='K') return max(x,y)==1;
    bool straight=(x==0 || y==0), diagonal=x==y;
    if(!((straight && (p=='R'||p=='Q')) ||
         (diagonal && (p=='B'||p=='Q')))) return false;
    int step=sign(dx)+8*sign(dy);
    for(int s=f+step;s!=t;s+=step) if(b[s]!='.') return false;
    return true;
}
bool attacked(const string& b,int t,bool byWhite){
    for(int f=0;f<64;f++)
        if(b[f]!='.' && light(b[f])==byWhite && geometry(b,f,t)) return true;
    return false;
}
bool check(const Position& p){
    int k=int(p.b.find(p.white?'K':'k'));
    return k<0 || attacked(p.b,k,!p.white);
}
int rookBit(int s){
    return s==7?1:s==0?2:s==63?4:s==56?8:0;
}
bool moveTo(Position& pos,int f,int t,char promotion='Q'){
    if(f<0||f>=64||t<0||t>=64||f==t) return false;
    Position q=pos;
    auto& b=q.b;
    bool w=q.white;
    char piece=b[f], kind=toupper(piece);
    if(piece=='.'||light(piece)!=w||
       (b[t]!='.' && (light(b[t])==w || toupper(b[t])=='K'))) return false;
    int dx=t%8-f%8, d=w?8:-8;
    q.ep=-1;
    if(kind=='P'){
        if(dx==0 && b[t]=='.'){
            if(t==f+2*d && f/8==(w?1:6) && b[f+d]=='.') q.ep=f+d;
            else if(t!=f+d) return false;
        } else {
            if(!geometry(b,f,t)) return false;
            if(b[t]=='.'){
                if(t!=pos.ep || b[t-d]!=(w?'p':'P')) return false;
                b[t-d]='.';
            }
        }
        if(t/8==(w?7:0)){
            if(string("QRBN").find(promotion)==string::npos) return false;
            piece=w?promotion:char(tolower(promotion));
        }
    } else if(kind=='K' && f==(w?4:60) && abs(t-f)==2){
        int step=t>f?1:-1, rook=f+(step>0?3:-4);
        if(!(q.rights&rookBit(rook)) || b[rook]!=(w?'R':'r') || check(q))
            return false;
        for(int s=f+step;s!=rook;s+=step) if(b[s]!='.') return false;
        if(attacked(b,f+step,!w)) return false;
        b[f+step]=b[rook]; b[rook]='.';
    } else if(!geometry(b,f,t)) return false;
    b[t]=piece; b[f]='.';
    if(check(q)) return false;
    if(kind=='K') q.rights &= w?12:3;
    q.rights &= ~(rookBit(f)|rookBit(t));
    q.white=!w; pos=q;
    return true;
}
long long perft(const Position& p,int depth){
    if(depth==0) return 1;
    long long total=0;
    for(int f=0;f<64;f++){
        if(p.b[f]=='.'||light(p.b[f])!=p.white) continue;
        for(int t=0;t<64;t++){
            bool prom=toupper(p.b[f])=='P' && t/8==(p.white?7:0);
            for(char choice:string(prom?"QRBN":"Q")){
                Position q=p;
                if(moveTo(q,f,t,choice)) total+=perft(q,depth-1);
            }
        }
    }
    return total;
}
string status(const Position& p){
    if(perft(p,1)) return check(p)?"check":"play";
    return check(p)?"mate":"stalemate";
}
Position sparse(){
    Position p; p.b=string(64,'.'); p.b[4]='K'; p.b[60]='k';
    p.rights=0; return p;
}
int main(){
    Position p;
    for(int d=1;d<=3;d++) cout << perft(p,d) << "\n";
    for(auto step:{pair<int,int>{13,21},{52,36},{14,30},{59,31}}){
        bool ok=moveTo(p,step.first,step.second); assert(ok);
    }
    cout << status(p) << "\n";
    auto s=sparse(); s.white=false; s.b=string(64,'.');
    s.b[56]='k'; s.b[42]='K'; s.b[41]='Q';
    cout << status(s) << "\n";
    auto a=sparse(); a.b[7]='R'; a.rights=1;
    assert(moveTo(a,4,6) && a.b[5]=='R' && a.rights==0);
    auto b=sparse(); b.b[36]='P'; b.b[35]='p'; b.ep=43;
    assert(moveTo(b,36,43) && b.b[35]=='.');
    auto c=sparse(); c.b[48]='P';
    assert(moveTo(c,48,56,'N') && c.b[56]=='N');
    auto pin=sparse(); pin.b[60]='r'; pin.b[63]='k'; pin.b[12]='R';
    assert(!moveTo(pin,12,13) && pin.b[12]=='R');
    auto through=sparse(); through.b[7]='R'; through.b[61]='r'; through.rights=1;
    assert(!moveTo(through,4,6));
}
```

```text
20
400
8902
mate
stalemate
```

## Reading the result

The candidate is discarded on rejection. A legal move changes side only after the moving king is checked. Permission loss is permanent even if a rook returns home. Clearing the permission for a captured home rook prevents a replacement rook from silently restoring castling rights. The optional en passant target lasts exactly one reply. The promotion parameter is used only for a promoting pawn.

The program favors clarity over search speed. A position with m legal choices has roughly m to the power d leaf sequences at depth d, although actual branching varies. This implementation tests up to 64 destinations per piece and scans the board for attacks. It holds O(d) fixed-size positions along the recursion. Faster engines enumerate candidate rays directly, cache king locations and use reversible state updates. Compare their output with this simpler generator on positions containing each special move.

For multiplayer use serialize accepted moves by game and ply. Require the expected position revision before applying a command. Save the exact accepted move, including promotion choice, and the resulting position. For repetition adjudication add position history and account for legal move availability including castling and en passant.

## Interview questions

### Why not permit the opposing king to be captured?

Checkmate ends the game with the side to move in check and no legal reply. Removing the king produces an invalid position and invalidates the safety test.

### What makes en passant a special king-safety test?

The captured pawn is removed from a square other than the destination. Both its square and the moving pawn's starting square can expose a previously blocked sliding attack.

### Do matching opening perft counts prove every rule works?

No. The first three plies do not reach ordinary castling or promotion. Add focused constructed positions, symmetry tests and comparisons against independent legal-move data, and test history-dependent draw rules separately.

## Revision

Separate attacks from legal moves. Apply special effects before testing king safety, preserve all history-dependent rights and test both aggregate counts and targeted positions.
