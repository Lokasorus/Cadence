{"id": "mc-library", "p": "lld", "g": "Machine coding", "title": "Library", "level": "Intermediate", "tags": ["Keep a title-level waiting list while lending individual copies", "Machine coding"], "prerequisites": "Queues, maps and object relationships", "related": ["uml-class", "uml-sequence", "uml-state"], "sources": {"System Design for Library Management - GeeksforGeeks": "https://www.geeksforgeeks.org/system-design/system-design-for-library-management/", "LLD lecture 4 · repository notes": "https://github.com/adityatandon15/Low-Level-Design-Course/blob/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2004/notes.pdf", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Keep a title-level waiting list while lending individual copies

One title has several copies. A member wants the next available copy, not a particular barcode. Storing a waiting list on each copy forces the member to guess which copy will return first. Storing a single borrowed flag on the title hides the number of available copies. Put a queue on the title and associate each active borrower with a physical copy.

## Rules and invariant

For this exercise one title has copies 41 and 42. A member can occupy one position across the active loans and waiting list. New members receive the lowest available barcode or join the end of the queue. Returning a copy transfers it directly to the oldest waiter when present. Only the current borrower can return it. We assume automatic acceptance by waiting members. A pickup window would introduce a distinct reserved state.

The catalog owns the physical inventory. The title desk owns the queue and active assignments. A membership set mirrors the union of borrowers and waiters so duplicates are rejected quickly. A free copy and a nonempty waiting queue must never coexist after an operation completes.

```dot
"Member request" -> "Already active or waiting?"
"Already active or waiting?" -> "Reject duplicate" [label="yes"]
"Already active or waiting?" -> "Free barcode?" [label="no"]
"Free barcode?" -> "Issue copy" [label="yes"]
"Free barcode?" -> "FIFO queue" [label="no"]
"Return barcode" -> "FIFO queue" [label="offer to head"]
"FIFO queue" -> "Issue copy" [label="handoff"]
```

## Worked example

Members 7 and 8 take copies 41 and 42. Members 9 and 10 queue in that order. Duplicate 9 must not occupy another slot. Member 7 returns 41 and it goes to 9. A stale second return by 7 cannot affect 9. When 8 returns 42, member 10 receives it. This is where checking just the barcode would lose a live loan.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <map>
#include <set>
#include <queue>
#include <cassert>
class Desk {
    std::set<int> free{41,42}, members;
    std::map<int,int> owner;
    std::queue<int> wait;
public:
    int request(int member){
        if(member<=0 || !members.insert(member).second) return -1;
        if(free.empty()){ wait.push(member); return 0; }
        int copy=*free.begin(); free.erase(copy);
        owner[copy]=member;
        return copy;
    }
    bool giveBack(int copy,int who){
        auto it=owner.find(copy);
        if(it==owner.end() || it->second!=who) return false;
        members.erase(who);
        if(wait.empty()){ owner.erase(it); free.insert(copy); }
        else { it->second=wait.front(); wait.pop(); }
        return true;
    }
    int borrower(int copy) const { return owner.at(copy); }
};
int main(){
    Desk d;
    for(int id:{7,8,9,10,9}) std::cout << d.request(id) << "\n";
    bool ok=d.giveBack(41,7), stale=d.giveBack(41,7);
    d.giveBack(42,8);
    std::cout << d.borrower(41) << " " << d.borrower(42) << "\n";
    assert(ok && !stale && d.borrower(41)==9 && d.borrower(42)==10);
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.*;
public class Plan {
    final TreeSet<Integer> free=new TreeSet<>(Set.of(41,42));
    final Set<Integer> members=new HashSet<>();
    final Map<Integer,Integer> owner=new HashMap<>();
    final ArrayDeque<Integer> waiting=new ArrayDeque<>();
    int request(int id){
        if(id<=0 || !members.add(id)) return -1;
        if(free.isEmpty()){waiting.addLast(id); return 0;}
        int copy=free.pollFirst();
        owner.put(copy,id); return copy;
    }
    boolean giveBack(int copy,int id){
        if(!Objects.equals(owner.get(copy),id)) return false;
        members.remove(id);
        if(waiting.isEmpty()){ owner.remove(copy); free.add(copy); }
        else owner.put(copy,waiting.removeFirst());
        return true;
    }
    public static void main(String[] args){
        Plan d=new Plan();
        for(int id:new int[]{7,8,9,10,9}) System.out.println(d.request(id));
        boolean ok=d.giveBack(41,7), stale=d.giveBack(41,7);
        d.giveBack(42,8);
        System.out.println(d.owner.get(41)+" "+d.owner.get(42));
        assert ok && !stale && d.owner.get(41)==9 && d.owner.get(42)==10;
    }
}
```

```text
41
42
0
0
-1
9 10
```

## Reading the result

The API returns a positive barcode for immediate success, zero for queued and minus one for rejection. A typed result can also include position or rejection reason. The handoff retains the queued member in the membership set because that member remains active. Removing and then forgetting to reinsert the member would permit a duplicate request.

For c copies and w waiters, the tree operations cost O(log(c+w+1)) and queue operations cost constant amortized time. Storage grows with copies and waiters. Coordinate all transitions for a title in one transaction or actor. A real return should carry a unique loan ID because a delayed message could refer to an earlier loan of the same copy by the same member. Separate historical rows preserve the audit trail.

## Interview questions

### Why make the queue title-specific?

Members accept any interchangeable copy. The next returned barcode should satisfy the oldest request regardless of its previous borrower.

### How would you support cancelling a place in line?

For small lists scan and remove the matching member. At scale an indexed linked list or cancellation tokens can avoid shifting a long queue. Clean up membership at the same time.

### What changes if a member has 24 hours to collect?

Reserve the copy for that member with a deadline and reservation identity. Expiration must check that exact identity before offering the copy to the next person. A late expiration must never cancel a newer claim.

## Revision

Separate bibliographic identity, physical copies, current borrowers and queue position. Test the handoff from a return to a waiter as one operation.
