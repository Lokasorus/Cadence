{"id": "mc-vending", "p": "lld", "g": "Machine coding", "title": "Vending machine", "level": "Intermediate", "tags": ["Keep credit and stock correct through failed purchases", "Machine coding"], "prerequisites": "State machines, enums and integer arithmetic", "related": ["pattern-state", "lld-state"], "sources": {"Vending Machine: System Design - GeeksforGeeks": "https://www.geeksforgeeks.org/system-design/vending-machine-high-level-system-design/", "Coder Army · 32 · State": "https://www.youtube.com/watch?v=bJPmvie_p4w", "LLD repository · lecture 32": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2032"}, "date": "2026-12-31"}

## Keep credit and stock correct through failed purchases

A vending kiosk accepts credits, sells one type of notebook for 30 units and returns any unused balance on request. The first version deducts 30 and then checks the shelf. When the shelf is empty the caller receives neither a notebook nor the original credit. Rearrange the operation so a refusal leaves all state untouched.

## Define the session

The machine owns available inventory. One local session owns inserted credit. Accept only tokens worth 10 or 20 up to a balance of 100. Reject new tokens after sellout, permit a refund at any time and preserve leftover credit after a purchase. Each successful vend removes one item and 30 credits. A second refund returns zero. This is a local accounting exercise. It assumes a successful dispense is indivisible and that any remaining credit can be returned.

A useful invariant is total accepted credit equals sales plus outstanding balance plus refunds. Another is initial stock equals remaining stock plus successful vends. We can derive labels such as ready and sold out from these values. Duplicating the same information in unrelated flags creates extra states to keep synchronized.

```dot
"Insert valid token" -> "Credit balance"
"Credit balance" -> "Stock and 30 credits?"
"Stock and 30 credits?" -> "Reject unchanged" [label="no"]
"Stock and 30 credits?" -> "Decrement stock and balance" [label="yes"]
"Decrement stock and balance" -> "Credit balance"
"Credit balance" -> "Refund and reset" [label="cancel"]
```

## Worked example

Start with one notebook. Insert 20 and request a vend. Insufficient balance leaves 20. Insert another 20, vend once and keep 10. The next request reports sold out before checking credit. Refunding returns 10 once. The accepted 40 is fully explained by one 30-unit purchase and one 10-unit refund.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <string>
#include <iostream>
#include <cassert>
class Kiosk {
    int stock=1, credit=0;
public:
    bool insert(int token){
        if(stock==0 || (token!=10 && token!=20) || credit>100-token) return false;
        credit+=token; return true;
    }
    std::string vend(){
        if(!stock) return "sold out";
        if(credit<30) return "insufficient";
        credit-=30; --stock; return "dispensed";
    }
    int refund(){ int old=credit; credit=0; return old; }
    int balance() const { return credit; }
};
int main(){
    Kiosk k;
    for(int token:{20,20}){
        k.insert(token);
        auto result=k.vend();
        std::cout << result << " " << k.balance() << "\n";
    }
    std::cout << k.vend() << "\n";
    int a=k.refund(), b=k.refund();
    std::cout << a << " " << b << "\n";
    assert(a==10 && b==0 && !k.insert(10));
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
public class Plan {
    private int stock=1,credit;
    boolean insert(int n){
        if(stock==0 || (n!=10 && n!=20) || credit>100-n) return false;
        credit+=n; return true;
    }
    String vend(){
        if(stock==0) return "sold out";
        if(credit<30) return "insufficient";
        credit-=30; stock--; return "dispensed";
    }
    int refund(){ int old=credit; credit=0; return old; }
    public static void main(String[] args){
        var k=new Plan();
        for(int n:new int[]{20,20}){
            k.insert(n);
            System.out.println(k.vend()+" "+k.credit);
        }
        System.out.println(k.vend());
        int a=k.refund(), b=k.refund();
        System.out.println(a+" "+b);
        assert a==10 && b==0 && !k.insert(10);
    }
}
```

```text
insufficient 20
dispensed 10
sold out
10 0
```

## Reading the result

The decision checks inventory before credit, which determines the error reported when both constraints fail. Each operation takes constant time and the state is fixed-size. The model assumes serialized commands for one session. A multi-selection machine would index quantities and prices by slot and validate the selected item against the same inventory version used to commit.

In a real dispenser a motor can jam. Introduce a pending operation with a durable ID, reserve inventory and wait for evidence of delivery. A missing acknowledgement is ambiguous. Record it for reconciliation rather than blindly issuing another item. A session timeout must resolve any pending vend before calculating a refund.

## Interview questions

### Why preserve excess credit?

It permits a second purchase or an explicit refund. Returning change immediately is also possible but requires a different session policy and possibly a bounded coin inventory.

### When do State objects become useful here?

When states such as dispensing, refunding and out of service accept different commands and perform distinct entry or exit work. Simple derived conditions are sufficient for these three operations.

### How would you test a timeout racing with a purchase?

Send both events to one serialized session, test each order and require exactly one disposition of the same balance. Verify the credit and stock conservation equations after both runs.

## Revision

Define refusal behavior before mutating state. Account for every token and unit of stock, then distinguish local commitment from confirmed physical delivery.
