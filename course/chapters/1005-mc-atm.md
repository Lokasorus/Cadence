{"id": "mc-atm", "p": "lld", "g": "Machine coding", "title": "ATM", "level": "Advanced", "tags": ["Find exact change with a bounded note inventory", "Machine coding"], "prerequisites": "Integer division, arrays and transactional updates", "related": ["mc-vending", "exceptions"], "sources": {"Design an ATM Machine - LeetCode": "https://leetcode.com/problems/design-an-atm-machine/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Find exact change with a bounded note inventory

An interviewer asks for the cash-dispensing component of an ATM. Clarify whether the requirement is to follow a mandated largest-first policy or to find any feasible exact combination. A prescribed policy can refuse a request even when a different combination exists. This exercise chooses any exact solution and uses larger notes first only as a tie breaker. The linked practice problem uses a specific greedy policy, so its expected behavior differs on some inputs.

Limit the program to a standalone arithmetic model. It receives counts of 20, 50 and 100 unit notes and an amount already validated by a caller. It has no card, account, PIN or banking connection. A successful request consumes exactly the selected notes. Failure returns an empty result and leaves the counts unchanged. Inputs are small nonnegative fixture values and a request is capped at 10,000 units.

## Plan before consuming

Try each feasible number of hundreds in descending order. For the remaining amount enumerate feasible fifties. The number of twenties is then determined. It must be integral and no larger than the available count. This explores every possible triple without a third loop. Commit only after all conditions succeed.

```dot
"Requested amount" -> "Try bounded hundreds"
"Try bounded hundreds" -> "Try bounded fifties"
"Try bounded fifties" -> "Remainder payable in twenties?"
"Remainder payable in twenties?" -> "Commit complete plan" [label="yes"]
"Remainder payable in twenties?" -> "Next combination" [label="no"]
"Next combination" -> "Reject unchanged" [label="exhausted"]
```

## Worked example

The inventory holds three twenties and one fifty. A request for 60 cannot be served with 50 because the remaining 10 is impossible. Try zero fifties and three twenties. This succeeds, leaving one fifty. A request for 40 now fails. A final request for 50 proves the failed search did not consume the remaining note.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <algorithm>
#include <array>
#include <iostream>
#include <cassert>
#include <stdexcept>
using Notes=std::array<int,3>;
class Dispenser {
    Notes stock;
public:
    explicit Dispenser(Notes n):stock(n){
        for(int count:n) if(count<0) throw std::invalid_argument("stock");
    }
    Notes take(int amount){
        if(amount<=0 || amount>10000) return {};
        for(int h=std::min(stock[2],amount/100);h>=0;--h){
            int rest=amount-100*h;
            for(int f=std::min(stock[1],rest/50);f>=0;--f){
                int r=rest-50*f;
                if(r%20 || r/20>stock[0]) continue;
                Notes plan{r/20,f,h};
                for(int i=0;i<3;++i) stock[i]-=plan[i];
                return plan;
            }
        }
        return {};
    }
};
int main(){
    Dispenser d(Notes{3,1,0});
    for(int target:{60,40,50}){
        auto p=d.take(target);
        std::cout << p[0] << " " << p[1] << " " << p[2] << "\n";
        int sum=20*p[0]+50*p[1]+100*p[2];
        assert(sum==(target==40 ? 0:target));
    }
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
public class Plan {
    private final int[] stock={3,1,0};
    int[] take(int amount){
        if(amount<=0 || amount>10000) return new int[3];
        for(int h=Math.min(stock[2],amount/100);h>=0;h--){
            int rest=amount-100*h;
            for(int f=Math.min(stock[1],rest/50);f>=0;f--){
                int r=rest-50*f;
                if(r%20!=0 || r/20>stock[0]) continue;
                int[] plan={r/20,f,h};
                for(int i=0;i<3;i++) stock[i]-=plan[i];
                return plan;
            }
        }
        return new int[3];
    }
    public static void main(String[] args){
        Plan d=new Plan();
        for(int n:new int[]{60,40,50}){
            int[] p=d.take(n);
            System.out.println(p[0]+" "+p[1]+" "+p[2]);
            assert 20*p[0]+50*p[1]+100*p[2]==(n==40?0:n);
        }
    }
}
```

```text
3 0 0
0 0 0
0 1 0
```

## Reading the result

The output order is twenties, fifties and hundreds. Because a valid request is positive, an all-zero triple unambiguously means refusal in this model. For H feasible hundred counts and F feasible fifty counts at most H × F pairs are examined. Storage is constant for three denominations. Additional denominations make direct enumeration expensive. Bounded dynamic programming can instead index reachable amounts and remember predecessors.

This program assumes one serialized caller and a complete in-memory update. A shared inventory needs reservation or version checking so two planners cannot claim the same notes. Planning exact quantities is a separate responsibility from accounting for externally confirmed delivery.

## Interview questions

### What invariant proves the result is feasible?

Every count is between zero and its starting inventory, and the weighted sum equals the target. Check both before committing a plan.

### Does the first solution minimize the number of notes for any denomination set?

No general optimality follows from descending enumeration. If minimum count is required, optimize explicitly and test alternative combinations.

### How can you test the solver beyond a few hand-picked amounts?

Exhaust small inventories and compare feasibility with a simple independent triple loop. On rejection verify the original counts are preserved and on success check the value and count equations.

## Revision

State the dispensing policy, distinguish feasibility from optimization and apply a complete plan only after all denominations are checked.
