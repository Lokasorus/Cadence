{"id": "mc-cart", "p": "lld", "g": "Machine coding", "title": "Shopping cart", "level": "Intermediate", "tags": ["Make a cart edit safe to repeat", "Machine coding"], "prerequisites": "Maps, versions and monetary arithmetic", "related": ["mc-inventory", "mc-food"], "sources": {"Cart - Storefront API": "https://shopify.dev/docs/api/storefront/latest/objects/Cart", "LLD repository · lecture 24": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2024", "Coder Army · Discount coupon": "https://www.youtube.com/watch?v=jbVevoGN_pM"}, "date": "2026-12-31"}

## Make a cart edit safe to repeat

Two tabs display a basket containing two notebooks. The phone changes the quantity to three while the laptop still shows two. A delayed laptop request sets it to one. An implementation that accepts every write silently loses an edit. The cart needs an explicit policy for stale views as well as rules for quantities and price calculation.

Use a cart version and absolute quantity commands. Each write includes the version the caller saw. A stale command returns conflict and includes no mutation. The caller can refresh and decide whether to reapply. A repeated absolute quantity against the current version is a no-op. A retry of a request whose response was lost may still receive conflict. To reproduce the exact original response the server would additionally need an operation identity.

## Pricing policy

A line is identified by SKU in this exercise. Different variants would require a compound key. Quantities are between 0 and 20. Zero removes a line. Server-side unit prices are 350 and 200 minor units. A single automatic discount applies when the subtotal reaches 1,000 units. Deduct ten percent, rounding the discount down to a whole minor unit. No tax, shipping or inventory hold is included. The displayed total is a quote.

```dot
"Set quantity and expected version" -> "Current version?"
"Current version?" -> "Conflict · refresh" [label="no"]
"Current version?" -> "Validate SKU and count" [label="yes"]
"Validate SKU and count" -> "Replace or erase line"
"Replace or erase line" -> "Advance only if changed"
"Read cart" -> "Subtotal then one discount"
```

## Worked example

At version 0 put two units of SKU 1 in the cart. The total becomes 700 and version becomes 1. A stale write referencing version 0 is refused. With version 1 add two of SKU 2. The subtotal is 1,100, the discount is 110 and the displayed total is 990. Removing SKU 2 again also removes the discount. The total returns to 700.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <map>
#include <string>
#include <cassert>
#include <iostream>
using namespace std;
class Cart {
    const map<int,int> prices{{1,350},{2,200}};
    map<int,int> qty;
    int version=0;
public:
    string setQty(int expected,int sku,int n){
        if(expected!=version) return "conflict";
        if(!prices.count(sku) || n<0 || n>20) return "invalid";
        auto it=qty.find(sku);
        int old=it==qty.end()?0:it->second;
        if(n==old) return "same";
        if(n) qty[sku]=n;
        else qty.erase(sku);
        ++version;
        return "updated";
    }
    int total() const {
        int sum=0;
        for(auto row:qty) sum+=row.second*prices.at(row.first);
        return sum-(sum>=1000?sum/10:0);
    }
};
int main(){
    Cart c;
    auto apply=[&](int v,int s,int n){
        auto status=c.setQty(v,s,n);
        cout << status << " " << c.total() << "\n";
    };
    apply(0,1,2); apply(0,1,1); apply(1,2,2);
    apply(2,2,2); apply(2,2,0);
    assert(c.total()==700 && c.setQty(3,1,-1)=="invalid");
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.*;
public class Plan {
    final Map<Integer,Integer> prices=Map.of(1,350,2,200);
    final Map<Integer,Integer> qty=new HashMap<>();
    int version;
    String setQty(int expected,int sku,int n){
        if(expected!=version) return "conflict";
        if(!prices.containsKey(sku) || n<0 || n>20) return "invalid";
        if(qty.getOrDefault(sku,0)==n) return "same";
        if(n==0) qty.remove(sku); else qty.put(sku,n);
        version++; return "updated";
    }
    int total(){
        int sum=0;
        for(var row:qty.entrySet()) sum+=row.getValue()*prices.get(row.getKey());
        return sum-(sum>=1000?sum/10:0);
    }
    public static void main(String[] args){
        var c=new Plan();
        for(int[] a:new int[][]{{0,1,2},{0,1,1},{1,2,2},{2,2,2},{2,2,0}})
            System.out.println(c.setQty(a[0],a[1],a[2])+" "+c.total());
        assert c.setQty(3,1,-1).equals("invalid");
    }
}
```

```text
updated 700
conflict 700
updated 990
same 990
updated 700
```

## Reading the result

The no-op does not advance the version, allowing the next command at version 2 to succeed. Deriving the total avoids storing a stale subtotal or discount. For k lines and a catalog of n products, tree price lookups cost O(k log(n+1)) while hash lookup gives expected O(k) traversal. The exercise has two bounded lines. For a production catalog use checked monetary arithmetic and one consistent price-list version.

The in-memory sequence assumes serialized updates. Persist the version comparison and mutation in one conditional write or transaction. Checkout must revalidate the quote and stock. Displaying a line in a cart does not entitle that user to a unit of scarce inventory.

## Interview questions

### Why use absolute quantities?

Repeating set-to-three cannot keep increasing the quantity. A repeated increment needs a request identity to distinguish a retry from a second click.

### Can a discount make adding an item reduce the total?

A threshold discount applied to the entire basket can create that discontinuity. Specify it deliberately and test totals just below, at and above the threshold.

### What if a retry conflicts even though its first attempt succeeded?

Read the recorded outcome by operation ID or reconcile the current cart with the intended quantity. Avoid overriding subsequent user edits automatically.

## Revision

Use stable line identities, state the precision and order of price rules and make conflicts observable. Keep the cart quote separate from final stock reservation.
