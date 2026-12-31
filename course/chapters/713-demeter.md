{"id": "demeter", "p": "lld", "g": "Principles", "title": "Law of Demeter", "level": "Intermediate", "tags": ["Ask the order for the delivery fact", "Principles"], "prerequisites": "Object relationships and message passing", "related": ["coupling", "lld-association"], "sources": {"Message Chains": "https://refactoring.guru/smells/message-chains", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Ask the order for the delivery fact

A delivery estimator begins by asking an order for its customer, then the customer for a profile, then the profile for an address and finally the address for a postal zone. The estimator has learned a chain of internal relationships. A move to saved contact profiles or multiple destinations forces every such caller to change.

The Law of Demeter encourages an object to collaborate with its direct neighbors. Diagnose what the caller is trying to discover. In this case a shipping quote needs the order's destination zone. A customer profile may be updated after checkout, so a walk through the live profile can even return the wrong answer for an existing order.

Capture the selected destination when creating the order. Let the estimator consume that value through an intention-revealing operation. Avoid creating a forwarding method for every possible profile field. If multiple clients need detailed data, a stable immutable view can be a better boundary.

```dot
"Checkout" -> "Capture destination"
"Capture destination" -> "Order snapshot"
"Quote policy" -> "Order snapshot" [label="delivery zone"]
"Customer profile" -> "Later address change" [style=dashed]
```

## Worked example

A shopper chooses the local zone for an order. The next day the profile changes to remote. Existing shipping should remain 30 units. A new order using the current profile costs 80. A design that repeatedly follows the live customer address would change the original quote to 80 too.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <cassert>
#include <iostream>
enum class Zone { Local, Remote };
struct Profile { Zone selected; };
class Order {
    const Zone destination;
public:
    explicit Order(Zone z) : destination(z) {}
    Zone deliveryZone() const { return destination; }
};
int quote(const Order& order) {
    return order.deliveryZone()==Zone::Local ? 30 : 80;
}
int main() {
    Profile customer{Zone::Local};
    Order first(customer.selected);
    customer.selected=Zone::Remote;
    Order second(customer.selected);
    std::cout << quote(first) << " " << quote(second) << "\n";
    assert(quote(first)==30 && quote(second)==80);
}
```

```text
30 80
```

## Reading the result

The estimator depends on the public zone meaning and the order's operation. It no longer needs to navigate profile objects. Snapshotting one enum costs constant space per order and lookup is constant time. A production quote may need a price-table version as well. If customers can reroute an order, model a validated change with repricing, audit and a clear cutoff.

## Interview questions

### Does every method chain violate this guideline?

No. A fluent builder returning itself can involve one collaborator throughout. The concern is knowledge of unrelated internal objects and their navigation paths.

### Why not move all shipping logic into Order?

Shipping rates may change independently of order state. Keep the stable destination fact with the order and the volatile tariff with the pricing policy.

### What if a hundred forwarding methods appear after a cleanup?

The intermediary may have become a middleman. Look for a meaningful operation or focused read model that groups the facts clients actually need.

## Revision

Replace fragile navigation with a domain question. Verify whether the answer must reflect current state or the state at a recorded event.
