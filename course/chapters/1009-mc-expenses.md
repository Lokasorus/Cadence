{"id": "mc-expenses", "p": "lld", "g": "Machine coding", "title": "Splitwise", "level": "Advanced", "tags": ["Split every cent and settle a group ledger", "Machine coding"], "prerequisites": "Integer division, maps and accounting invariants", "related": ["lld-state", "idempotency"], "sources": {"System Design of Splitwise Backend (Expense Sharing Apps) - GeeksforGeeks": "https://www.geeksforgeeks.org/system-design/system-design-of-backend-for-expense-sharing-apps-like-splitwise/", "LLD repository · lecture 31": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2031", "Coder Army · Splitwise": "https://www.youtube.com/watch?v=cWtBZUAQpcc"}, "date": "2026-12-31"}

## Split every cent and settle a group ledger

Three roommates share a purchase costing 100 cents. Rounding one third to 33 cents assigns only 99 cents. Recording a floating approximation for each person postpones the mismatch until settlement. A group ledger should account for every minor unit and explain who owes it.

This interview design models equal splits in a single currency. A payer advances the whole amount and may also be a participant. Store a signed net balance per person. A positive balance means the group owes that person money, and a negative balance means the person owes the group. Every recorded expense must preserve a sum of zero. A full product should keep the original expense records as well, so users can inspect and correct them later.

## Allocate a remainder deterministically

Sort unique participants by a stable ID. Give each the integer quotient. Distribute one additional cent to each of the first remainder participants. For a fixed set the result is independent of input ordering. This tie breaker can favor certain IDs over many expenses, so a rotating start based on the recorded expense number is a possible policy change.

Settlement uses separate debtor and creditor queues. Pair the front entries and transfer the smaller remaining amount. At least one person reaches zero after each transfer. These are suggested reimbursements. The program moves no real funds.

```dot
"Expense · 100 paid by 1" -> "Split · 34, 33, 33"
"Split · 34, 33, 33" -> "Net · +66, −33, −33"
"Net · +66, −33, −33" -> {"2 pays 1 · 33" "3 pays 1 · 33"}
```

## Worked example

Member 1 pays 100 for members 1, 2 and 3. The first split produces +66, −33, −33. Member 2 then pays 60 for members 2 and 3. Their additional balances are +30 and −30. Final balances become +66, −3 and −63. Member 2 reimburses 1 by 3 and member 3 reimburses 1 by 63.

Reject an empty group or duplicate participant before modifying the ledger. The fixture uses positive known IDs and bounded amounts. It assumes total balances fit signed 64-bit integers.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <map>
#include <vector>
#include <algorithm>
#include <iostream>
#include <cassert>
using namespace std;
class Ledger {
    map<int,long long> net;
public:
    bool add(int payer,long long cents,vector<int> ids){
        sort(ids.begin(),ids.end());
        if(payer<=0 || cents<=0 || ids.empty() || ids.front()<=0 ||
           adjacent_find(ids.begin(),ids.end())!=ids.end()) return false;
        long long n=ids.size();
        net[payer]+=cents;
        for(long long i=0;i<n;++i) net[ids[i]]-=cents/n+(i<cents%n);
        return true;
    }
    void settle() const {
        vector<pair<int,long long>> debt,credit;
        for(auto row:net){
            if(row.second<0) debt.emplace_back(row.first,-row.second);
            if(row.second>0) credit.push_back(row);
        }
        size_t i=0,j=0;
        while(i<debt.size() && j<credit.size()){
            auto& d=debt[i]; auto& c=credit[j];
            auto x=min(d.second,c.second);
            cout << d.first << " -> " << c.first << " " << x << "\n";
            d.second-=x; c.second-=x;
            if(!d.second) ++i;
            if(!c.second) ++j;
        }
        assert(i==debt.size() && j==credit.size());
    }
};
int main(){
    Ledger g;
    g.add(1,100,{3,1,2}); g.add(2,60,{2,3});
    assert(!g.add(1,40,{2,2}));
    g.settle();
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.*;
public class Plan {
    final Map<Integer,Long> net=new TreeMap<>();
    boolean add(int payer,long cents,List<Integer> participants){
        var ids=new TreeSet<>(participants);
        if(payer<=0 || cents<=0 || ids.isEmpty() || ids.first()<=0 ||
           ids.size()!=participants.size()) return false;
        net.merge(payer,cents,Long::sum);
        int n=ids.size(),i=0;
        for(int id:ids) net.merge(id,-(cents/n+(i++<cents%n?1:0)),Long::sum);
        return true;
    }
    void settle(){
        var d=new ArrayDeque<long[]>(); var c=new ArrayDeque<long[]>();
        net.forEach((id,v)->{
            if(v<0) d.add(new long[]{id,-v});
            if(v>0) c.add(new long[]{id,v});
        });
        while(!d.isEmpty() && !c.isEmpty()){
            var a=d.peek(); var b=c.peek();
            long x=Math.min(a[1],b[1]);
            System.out.println(a[0]+" -> "+b[0]+" "+x);
            a[1]-=x; b[1]-=x;
            if(a[1]==0) d.remove();
            if(b[1]==0) c.remove();
        }
        assert d.isEmpty() && c.isEmpty();
    }
    public static void main(String[] args){
        Plan g=new Plan();
        g.add(1,100,List.of(3,1,2)); g.add(2,60,List.of(2,3));
        assert !g.add(1,40,List.of(2,2));
        g.settle();
    }
}
```

```text
2 -> 1 3
3 -> 1 63
```

## Reading the result

Each share removes exactly the amount added to the payer in aggregate. The payer's own share cancels part of that credit. Settlement operates on copies and leaves the original ledger available for audit. With k participants and n known members, one expense takes O(k log k + k log(n+1)) time. Settlement scans n balances and emits at most one fewer transfer than the number of nonzero balances.

This greedy pairing is feasible under unrestricted reimbursements but does not guarantee a minimum number of transfers. It can also create pairs that never shared an expense directly. Agree on that policy first. For concurrent edits assign each expense a unique ID, store its validated shares in a transaction and apply updates exactly once. Reverse the original recorded shares during correction.

## Interview questions

### Why not use a separate debt for every ordered pair?

That representation preserves bilateral history but can grow quadratically. Netting is compact when the group agrees to settle globally. Keep original records for explanations.

### What if the payer is outside the participant list?

The payer receives the entire credit while the listed participants absorb all shares. The zero-sum invariant still holds.

### How do you handle multiple currencies?

Keep independent balances and settlement plans per currency unless an explicit conversion with rate, date and rounding rules is agreed. Adding unconverted units violates the accounting interpretation.

## Revision

Choose the smallest monetary unit, make remainder allocation repeatable, conserve the total and separate suggested settlement from recorded payment.
