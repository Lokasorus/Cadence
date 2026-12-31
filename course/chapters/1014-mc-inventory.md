{"id": "mc-inventory", "p": "lld", "g": "Machine coding", "title": "Inventory", "level": "Advanced", "tags": ["Reserve stock across several items without overselling", "Machine coding"], "prerequisites": "Maps, transactions and invariants", "related": ["lld-state", "mc-seats"], "sources": {"LLD repository · lecture 26": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2026", "Coder Army · Zepto": "https://www.youtube.com/watch?v=FcbsppIX0bg", "PostgreSQL: Documentation: 19: 13.3. Explicit Locking": "https://www.postgresql.org/docs/current/explicit-locking.html"}, "date": "2026-12-31"}

## Reserve stock across several items without overselling

A store reports ten units of a product. Four have been promised to open orders but have not left the warehouse. Selling the full ten again would oversubscribe inventory. Subtracting the same four when reserving and when shipping would lose stock twice. Separate physical on-hand quantity from reserved quantity. Available equals on-hand minus reserved.

Use one warehouse and one balance per product. An order reserves positive quantities of several distinct products. Validate the entire request before changing a balance. Shipping decreases both physical and reserved quantities. Cancelling decreases only reserved. A reservation can reach one terminal state. Unknown order IDs, repeated reservation IDs and repeated terminal operations are refused.

## Derive each mutation

For an item with physical quantity P and reserved quantity R, require 0 ≤ R ≤ P. Reserving q is legal when q ≤ P − R. Cancellation moves R to R − q. Shipping moves both P and R down by q, leaving availability unchanged from just before shipping. These equations serve as tests as well as implementation rules.

```dot
"Start · on hand 10, held 0" -> "Available 6 · reserved 4" [label="reserve 4"]
"Available 6 · reserved 4" -> "On hand 6 · reserved 0" [label="ship"]
"Available 6 · reserved 4" -> "On hand 10 · reserved 0" [label="cancel"]
```

## Worked example

SKU 1 has ten units and SKU 2 has two. A request for four units of 1 and three of 2 fails entirely. Order 8 reserves four of 1 and two of 2. Available becomes 6 and 0. Ship 8, then attempt to cancel 8. The late cancellation must not recreate stock. Order 9 reserves the six remaining units of 1 and cancels, restoring availability to six.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <cassert>
#include <map>
#include <set>
#include <iostream>
using namespace std;
using Lines=map<int,int>;
class Warehouse {
    Lines physical{{1,10},{2,2}}, held{{1,0},{2,0}};
    map<int,Lines> active;
    set<int> seen;
public:
    int available(int sku) const { return physical.at(sku)-held.at(sku); }
    bool reserve(int id,const Lines& lines){
        if(id<=0 || seen.count(id) || lines.empty()) return false;
        for(auto r:lines)
            if(!physical.count(r.first) || r.second<=0 ||
               r.second>available(r.first)) return false;
        active.emplace(id,lines); seen.insert(id);
        for(auto r:lines) held.at(r.first)+=r.second;
        return true;
    }
    bool finish(int id,bool ship){
        auto it=active.find(id);
        if(it==active.end()) return false;
        for(auto r:it->second){
            held.at(r.first)-=r.second;
            if(ship) physical.at(r.first)-=r.second;
        }
        active.erase(it); return true;
    }
};
int main(){
    Warehouse w;
    bool bad=w.reserve(7,{{1,4},{2,3}});
    assert(!bad && w.available(1)==10);
    w.reserve(8,{{1,4},{2,2}});
    cout << w.available(1) << " " << w.available(2) << "\n";
    w.finish(8,true);
    assert(!w.finish(8,false));
    w.reserve(9,{{1,6}});
    cout << w.available(1) << "\n";
    w.finish(9,false);
    cout << w.available(1) << "\n";
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.*;
public class Plan {
    final Map<Integer,Integer> physical=new HashMap<>(Map.of(1,10,2,2));
    final Map<Integer,Integer> held=new HashMap<>(Map.of(1,0,2,0));
    final Map<Integer,Map<Integer,Integer>> active=new HashMap<>();
    final Set<Integer> seen=new HashSet<>();
    int available(int sku){return physical.get(sku)-held.get(sku);}
    boolean reserve(int id,Map<Integer,Integer> lines){
        if(id<=0 || seen.contains(id) || lines.isEmpty()) return false;
        var copy=Map.copyOf(lines);
        for(var r:copy.entrySet())
            if(!physical.containsKey(r.getKey()) || r.getValue()<=0 ||
               r.getValue()>available(r.getKey())) return false;
        active.put(id,copy); seen.add(id);
        copy.forEach((k,n)->held.merge(k,n,Integer::sum));
        return true;
    }
    boolean finish(int id,boolean ship){
        var lines=active.remove(id);
        if(lines==null) return false;
        lines.forEach((k,n)->{
            held.merge(k,-n,Integer::sum);
            if(ship) physical.merge(k,-n,Integer::sum);
        });
        return true;
    }
    public static void main(String[] args){
        var w=new Plan();
        boolean bad=w.reserve(7,Map.of(1,4,2,3));
        assert !bad && w.available(1)==10;
        w.reserve(8,Map.of(1,4,2,2));
        System.out.println(w.available(1)+" "+w.available(2));
        w.finish(8,true); assert !w.finish(8,false);
        w.reserve(9,Map.of(1,6)); System.out.println(w.available(1));
        w.finish(9,false); System.out.println(w.available(1));
    }
}
```

```text
6 0
0
6
```

## Reading the result

A map requires one normalized entry per SKU. Combine duplicate cart lines before validation. Treat an empty request and negative quantities as errors. The sample records successful reservation IDs even after completion to prevent reuse. It assumes serialized calls, valid typed inputs and ordinary allocation success.

With k lines, s products and h order IDs, C++ uses O(k log(s+1) + log(h+1)) work per reservation. Java hash operations take expected linear work in k. Memory includes active lines and historical IDs. A production service should persist the original outcome for idempotent replay and define retention. Lock product rows in a stable order and commit inventory and reservation records in one transaction. For multiple warehouses use explicit reservation states and compensating releases.

## Interview questions

### Why does shipping leave availability unchanged?

Those items were already unavailable while reserved. Lowering physical and reserved by the same amount keeps their difference constant.

### How do you handle a warehouse recount below reserved stock?

Record the discrepancy and reconcile commitments explicitly. Silently forcing available to zero hides an unmet obligation and does not tell fulfillment which orders need attention.

### How would you test all-or-nothing behavior?

Force failure on the last item of a multi-item request. Compare every balance before and after. Then interleave two requests for the final unit and verify a single committed reservation.

## Revision

Track physical, held and available quantities separately. Validate every line, choose one terminal action and enforce the complete change as one transaction.
