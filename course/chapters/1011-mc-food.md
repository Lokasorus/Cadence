{"id": "mc-food", "p": "lld", "g": "Machine coding", "title": "Food delivery", "level": "Advanced", "tags": ["Preserve the accepted meal price through delivery", "Machine coding"], "prerequisites": "Value objects, maps and lifecycle states", "related": ["pattern-state", "lld-composition"], "sources": {"LLD repository · lecture 11": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2011", "LLD repository · lecture 26": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2026", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Preserve the accepted meal price through delivery

An ordering app calculates a bill by traversing the restaurant's live menu whenever a customer opens order history. A menu correction now changes a bill for food delivered yesterday. A second defect allows a cart containing items from two restaurants to reach a single kitchen. Both problems come from mixing the editable cart, the current catalog and the accepted order.

Model one restaurant per cart and one delivery per order. A line identifies a menu item, quantity and last quoted unit price. At checkout revalidate every line against the current restaurant and price. If anything changed, request a fresh quote. After acceptance store a snapshot of the lines and total. A restaurant can accept and prepare an order. A courier can pick up a ready order and mark it delivered. Cancellation is allowed before acceptance. This exercise omits routing, payment and tax calculation.

## Keep pricing and fulfillment independent

A purchase-order record owns what was promised. A fulfillment state machine controls which events are legal. Check transitions centrally. Giving each actor an arbitrary setStatus method makes it possible to move directly from placed to delivered. In a real service authorization is checked before applying the transition.

```dot
"Cart quote" -> "Check menu and restaurant"
"Check menu and restaurant" -> "Requote" [label="price changed"]
"Check menu and restaurant" -> "Placed" [label="snapshot"]
"Placed" -> "Cancelled"
"Placed" -> "Accepted" -> "Ready" -> "Picked up" -> "Delivered"
```

## Worked example

Two portions of dish 7 at 120 units and one dish 8 at 50 cost 290. If dish 7 changes to 140 before checkout, the old quote must be refused. If it changes after checkout, the accepted order remains 290. The test also attempts pickup before the kitchen accepts. That command must leave the state unchanged so the proper sequence still works.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <map>
#include <vector>
#include <stdexcept>
#include <cassert>
using namespace std;
struct Item { int restaurant,price; };
struct Line { int id,qty,quoted; };
using Menu=map<int,Item>;
enum class Stage { Placed,Accepted,Ready,Picked,Delivered,Cancelled };
class Order {
    const vector<Line> lines;
    long long amount=0;
    Stage current=Stage::Placed;
public:
    Order(int restaurant,const Menu& menu,vector<Line> cart):lines(cart){
        if(lines.empty() || lines.size()>100) throw invalid_argument("cart");
        for(auto l:lines){
            auto it=menu.find(l.id);
            if(it==menu.end() || it->second.restaurant!=restaurant ||
               it->second.price!=l.quoted || l.quoted<0 || l.qty<1 || l.qty>20)
                throw invalid_argument("requote");
            amount+=1LL*l.qty*l.quoted;
        }
    }
    long long total() const { return amount; }
    bool advance(Stage s){
        using S=Stage;
        bool allowed=(current==S::Placed && (s==S::Accepted || s==S::Cancelled))
            || (current==S::Accepted && s==S::Ready)
            || (current==S::Ready && s==S::Picked)
            || (current==S::Picked && s==S::Delivered);
        if(allowed) current=s;
        return allowed;
    }
};
int main(){
    Menu menu{{7,{1,120}},{8,{1,50}}};
    vector<Line> cart{{7,2,120},{8,1,50}};
    Order order(1,menu,cart);
    menu.at(7).price=140;
    cout << order.total() << "\n";
    try { Order stale(1,menu,cart); assert(false); }
    catch(const invalid_argument& e){ cout << e.what() << "\n"; }
    for(auto s:{Stage::Picked,Stage::Accepted,Stage::Ready,Stage::Picked,Stage::Delivered})
        cout << order.advance(s);
    cout << "\n";
    assert(order.total()==290 && !order.advance(Stage::Cancelled));
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.*;
public class Plan {
    record Item(int restaurant,int price){}
    record Line(int id,int qty,int quoted){}
    enum Stage { PLACED, ACCEPTED, READY, PICKED, DELIVERED, CANCELLED }
    static class Order {
        final List<Line> lines;
        final long total;
        private Stage current=Stage.PLACED;
        Order(int id,Map<Integer,Item> menu,List<Line> cart){
            lines=List.copyOf(cart);
            if(lines.isEmpty() || lines.size()>100) throw new IllegalArgumentException("cart");
            long sum=0;
            for(var l:lines){
                var item=menu.get(l.id());
                if(item==null || item.restaurant()!=id || item.price()!=l.quoted() ||
                   l.quoted()<0 || l.qty()<1 || l.qty()>20)
                    throw new IllegalArgumentException("requote");
                sum+=(long)l.qty()*l.quoted();
            }
            total=sum;
        }
        boolean advance(Stage s){
            boolean ok=switch(current){
                case PLACED -> s==Stage.ACCEPTED || s==Stage.CANCELLED;
                case ACCEPTED -> s==Stage.READY;
                case READY -> s==Stage.PICKED;
                case PICKED -> s==Stage.DELIVERED;
                default -> false;
            };
            if(ok) current=s;
            return ok;
        }
    }
    public static void main(String[] args){
        var m=new HashMap<>(Map.of(7,new Item(1,120),8,new Item(1,50)));
        var cart=List.of(new Line(7,2,120),new Line(8,1,50));
        var o=new Order(1,m,cart); m.put(7,new Item(1,140));
        System.out.println(o.total);
        try { new Order(1,m,cart); throw new AssertionError(); }
        catch(IllegalArgumentException e){ System.out.println(e.getMessage()); }
        for(var s:List.of(Stage.PICKED,Stage.ACCEPTED,Stage.READY,Stage.PICKED,Stage.DELIVERED))
            System.out.print(o.advance(s)?1:0);
        System.out.println();
        assert !o.advance(Stage.CANCELLED);
    }
}
```

```text
290
requote
01111
```

## Reading the result

The first rejected pickup prints zero. Four legal transitions produce four ones. A failing constructor publishes no partly formed order. The captured values survive subsequent menu edits. With k lines and n menu items, C++ uses O(k log n) lookup work while a hash-based menu uses expected O(k) for bounded keys. Order storage is O(k) and each transition is constant work.

Production checkout should bind one menu version and an idempotency key to the order transaction. When cancellation races with acceptance, update only the expected state and version. Emit delivery work from a durable event record after the transition succeeds. The example uses integer prices and bounded quantities to keep totals exact.

## Interview questions

### How do you handle several restaurants in a real cart?

Create a parent checkout linking independently priced fulfillment orders. Decide whether partial acceptance is allowed and how fees and refunds are attributed.

### Why not trust the client-side price?

It may be obsolete. Recalculate or validate a signed, unexpired server quote and obtain confirmation for any change before creating a purchase.

### What if a courier repeats a delivery update?

Use a stable event identity and a recorded outcome. A repeated successful event can return its prior result without moving state again or sending a duplicate notification.

## Revision

Validate the entire cart, snapshot accepted prices and make fulfillment a guarded sequence. Preserve the relationship between business events and durable side effects.
