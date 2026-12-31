{"id": "mc-commerce", "p": "lld", "g": "Machine coding", "title": "E-commerce", "level": "Advanced", "tags": ["Recover checkout when a payment outcome is uncertain", "Machine coding"], "prerequisites": "State transitions, idempotency and compensation", "related": ["mc-cart", "mc-inventory", "idempotency"], "sources": {"LLD repository · lecture 26": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2026", "Transactional outbox pattern - AWS Prescriptive Guidance": "https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html", "Stripe · Payment lifecycle": "https://docs.stripe.com/payments/paymentintents/lifecycle"}, "date": "2026-12-31"}

## Recover checkout when a payment outcome is uncertain

A shop reserves the last unit, sends a payment request and loses the response. If checkout releases the item immediately, another buyer can purchase an item that may already have been paid for. Sending a fresh charge request risks a duplicate. The missing information is whether the first attempt committed. Design a state that can represent uncertainty.

One order owns a stable identity, a reservation and an attempt outcome. The workflow starts in Held. A timeout moves it to Checking without releasing anything. An authoritative success moves Held or Checking to Paid and creates a shipment intent. A definitive decline moves the order to Cancelled and restores stock exactly once. A result conflicting with an already recorded terminal state needs reconciliation. Do not silently replace the first outcome.

## Separate facts from side effects

Stock ownership and shipment intent belong to the same local transition. A shipping worker can later deliver the intent using the order ID as a deduplication key. An outbox is a durable collection of such pending messages written inside the same transaction as the underlying order. The small local example uses a set to illustrate one intent per order. It is neither a persistent queue nor a live payment integration.

```dot
"Held" -> "Checking" [label="timeout"]
{"Held" "Checking"} -> "Paid" [label="confirmed"]
{"Held" "Checking"} -> "Cancelled" [label="declined"]
"Paid" -> "One shipment intent"
"Cancelled" -> "Return one unit"
```

## Worked example

Start with one unit. Order 7 reserves it. Its timeout must leave available stock at zero. Order 8 cannot enter while 7 is unresolved. Confirmation for 7 arrives twice. Both calls report paid and the shipment intent count stays one. A late decline is flagged for review. In a separate shop a genuine decline releases the unit and the next checkout succeeds.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <cassert>
#include <map>
#include <set>
#include <string>
#include <iostream>
using namespace std;
enum class Event { Timeout,Success,Decline };
class Shop {
    int freeUnits=1;
    map<int,string> status;
    set<int> shipment;
public:
    bool begin(int id){
        if(id<=0) return false;
        if(status.count(id)) return true;
        if(!freeUnits) return false;
        status[id]="held"; --freeUnits; return true;
    }
    string apply(int id,Event e){
        auto it=status.find(id);
        if(it==status.end()) return "unknown";
        string& state=it->second;
        if(state=="paid" || state=="cancelled"){
            if((state=="paid" && e==Event::Decline) ||
               (state=="cancelled" && e==Event::Success)) return "review";
            return state;
        }
        if(e==Event::Timeout) state="checking";
        else if(e==Event::Decline){ ++freeUnits; state="cancelled"; }
        else { shipment.insert(id); state="paid"; }
        return state;
    }
    int jobs() const { return int(shipment.size()); }
};
int main(){
    Shop a; a.begin(7);
    cout << a.apply(7,Event::Timeout) << "\n";
    assert(!a.begin(8));
    for(auto e:{Event::Success,Event::Success,Event::Decline})
        cout << a.apply(7,e) << "\n";
    cout << a.jobs() << "\n";
    Shop b; b.begin(9); b.apply(9,Event::Decline); b.apply(9,Event::Decline);
    assert(b.begin(10) && !b.begin(11));
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.*;
public class Plan {
    enum Event { TIMEOUT,SUCCESS,DECLINE }
    int free=1;
    final Map<Integer,String> state=new HashMap<>();
    final Set<Integer> shipment=new HashSet<>();
    boolean begin(int id){
        if(id<=0) return false;
        if(state.containsKey(id)) return true;
        if(free==0) return false;
        state.put(id,"held"); free--; return true;
    }
    String apply(int id,Event e){
        String s=state.get(id);
        if(s==null) return "unknown";
        if(s.equals("paid") || s.equals("cancelled")){
            if((s.equals("paid") && e==Event.DECLINE) ||
               (s.equals("cancelled") && e==Event.SUCCESS)) return "review";
            return s;
        }
        if(e==Event.TIMEOUT) s="checking";
        else if(e==Event.DECLINE){free++; s="cancelled";}
        else {shipment.add(id); s="paid";}
        state.put(id,s); return s;
    }
    public static void main(String[] args){
        Plan a=new Plan(); a.begin(7);
        System.out.println(a.apply(7,Event.TIMEOUT));
        assert !a.begin(8);
        for(Event e:List.of(Event.SUCCESS,Event.SUCCESS,Event.DECLINE))
            System.out.println(a.apply(7,e));
        System.out.println(a.shipment.size());
        Plan b=new Plan(); b.begin(9); b.apply(9,Event.DECLINE); b.apply(9,Event.DECLINE);
        assert b.begin(10) && !b.begin(11);
    }
}
```

```text
checking
paid
paid
review
1
```

## Reading the result

Here begin returns whether the order exists or could be created, so a repeated cancelled order ID does not reserve a fresh unit. The example assumes one product, identical payload on retry and serial events. A real order must bind the ID to immutable cart contents and an amount. A new purchase gets a new ID. Model an explicit authoritative check when the external answer remains uncertain.

The C++ maps and set take logarithmic work per event in order count. Java uses expected constant lookups. Retained history grows linearly. A durable implementation needs row-level serialization and a transaction spanning reservation, order record and local delivery intents. An external service call should not hold those database locks for its entire duration.

## Interview questions

### Why not release the reservation on every timeout?

Timeout describes the caller's knowledge. The external operation may have completed. Resolve the outcome or run a deliberate compensation policy before reallocating scarce inventory.

### Does one outbox row imply exactly one shipment?

A worker can deliver successfully and crash before acknowledgement. The downstream operation also needs deduplication by a stable shipment identity.

### How do you avoid indefinite holds?

Record reconciliation deadlines, retry bounded status queries and surface unresolved cases. If the policy releases stock before certainty, handle late success explicitly with replacement fulfillment or compensation.

## Revision

Represent uncertainty in the state machine. Tie retries to immutable identity, preserve inventory obligations and make every terminal side effect safe to repeat.
