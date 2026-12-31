{"id": "mc-payment", "p": "lld", "g": "Machine coding", "title": "Payment processing", "level": "Advanced", "tags": ["Reconcile a charge whose reply was lost", "Machine coding"], "prerequisites": "State machines, command identity and durable records", "related": ["mc-commerce", "idempotency", "mc-notifications"], "sources": {"Coder Army · Payment Gateway": "https://www.youtube.com/watch?v=36FDqIRBGRg", "LLD repository · lecture 23": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2023", "Stripe · Idempotent requests": "https://docs.stripe.com/api/idempotent_requests", "Stripe · Payment lifecycle": "https://docs.stripe.com/payments/paymentintents/lifecycle", "Transactional outbox pattern - AWS Prescriptive Guidance": "https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html"}, "date": "2026-12-31"}

## Reconcile a charge whose reply was lost

A checkout submits an order for 1299 minor units. The gateway records success, then the connection closes before the shop sees a receipt. Treating the exception as a decline can invite a second charge. Treating it as success may fulfill an unpaid order. The application needs a state representing incomplete knowledge.

Model one payment operation in one fixed currency. Its key is supplied once and bound to an immutable amount. A repeated key with another amount is a conflict. The example gateway retains the first decision and supports lookup by the same key. These are explicit fixture guarantees. A real integration must check the provider's documented retention, lookup and retry behavior. All records here are synthetic and no credentials or money are used.

## Keep gateway and merchant histories separate

The shop records a pending operation before crossing the process boundary. The adapter submits it and interprets a definitive success or decline. After an ambiguous reply a retry checks the provider's stored decision. A known success creates one fulfillment intent keyed by payment. A second success notification must leave that count unchanged. The set models a unique outbox record. Actual fulfillment belongs to another worker.

The fixture declines amounts above 2000 to exercise the failure branch. This arbitrary threshold has no financial meaning. Refunds, partial captures, authentication challenges and disputes require separate lifecycle rules.

```dot
"New operation" -> "Pending"
"Pending" -> "Unknown" [label="reply lost"]
"Unknown" -> "Look up key"
"Look up key" -> {"Paid" "Declined"}
"Pending" -> "Paid" [label="receipt"]
"Paid" -> "One fulfillment intent"
```

## Worked example

Submit A for 1299 and drop the reply. The gateway has one success but the merchant still reports unknown. Trying A for 1300 returns conflict without contacting the gateway. Retry A for 1299 twice. A lookup resolves the first retry and a terminal record answers the second. Submit B for 2500 and observe a decline. There are two recorded decisions, one successful charge and one fulfillment intent.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <map>
#include <set>
#include <string>
#include <cassert>
using namespace std;
struct Gateway {
    map<string,string> decisions;
    int successes=0;
    string submit(string key,int amount,bool lost){
        auto r=decisions.emplace(key,amount<=2000?"paid":"declined");
        if(r.second && r.first->second=="paid") ++successes;
        return lost?"unknown":r.first->second;
    }
    string lookup(string key) const {
        return decisions.count(key)?decisions.at(key):"unknown";
    }
};
class Shop {
    map<string,pair<int,string>> ledger;
    set<string> intents;
public:
    string pay(Gateway& g,string key,int amount,bool lost=false){
        if(key.empty() || amount<=0) return "invalid";
        auto inserted=ledger.emplace(key,make_pair(amount,"pending"));
        auto& r=inserted.first->second;
        if(r.first!=amount) return "conflict";
        if(inserted.second) r.second=g.submit(key,amount,lost);
        else if(r.second=="unknown") r.second=g.lookup(key);
        if(r.second=="paid") intents.insert(key);
        return r.second;
    }
    int count() const {return intents.size();}
};
int main(){
    Gateway g;
    Shop s;
    cout<<s.pay(g,"A",1299,true)<<"\n";
    assert(s.count()==0 && g.successes==1);
    cout<<s.pay(g,"A",1300)<<"\n";
    for(int i=0;i<2;i++) cout<<s.pay(g,"A",1299)<<"\n";
    cout<<s.pay(g,"B",2500)<<"\n";
    cout<<g.decisions.size()<<" "<<g.successes<<" "<<s.count()<<"\n";
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.*;
public class Plan {
    static class Gateway {
        Map<String,String> decisions=new HashMap<>();
        int successes;
        String submit(String key,int amount,boolean lost){
            if(!decisions.containsKey(key)){
                decisions.put(key,amount<=2000?"paid":"declined");
                if(amount<=2000) successes++;
            }
            return lost?"unknown":decisions.get(key);
        }
        String lookup(String key){return decisions.getOrDefault(key,"unknown");}
    }
    record Row(int amount,String status){}
    Map<String,Row> ledger=new HashMap<>();
    Set<String> intents=new HashSet<>();
    String pay(Gateway g,String key,int amount,boolean lost){
        if(key.isEmpty() || amount<=0) return "invalid";
        Row old=ledger.putIfAbsent(key,new Row(amount,"pending"));
        if(old!=null && old.amount()!=amount) return "conflict";
        String result=old==null?g.submit(key,amount,lost):old.status();
        if(old!=null && result.equals("unknown")) result=g.lookup(key);
        ledger.put(key,new Row(amount,result));
        if(result.equals("paid")) intents.add(key);
        return result;
    }
    public static void main(String[] args){
        var g=new Gateway();
        var s=new Plan();
        System.out.println(s.pay(g,"A",1299,true));
        assert s.intents.isEmpty() && g.successes==1;
        System.out.println(s.pay(g,"A",1300,false));
        for(int i=0;i<2;i++) System.out.println(s.pay(g,"A",1299,false));
        System.out.println(s.pay(g,"B",2500,false));
        System.out.println(g.decisions.size()+" "+g.successes+" "+s.intents.size());
    }
}
```

```text
unknown
conflict
paid
paid
declined
2 1 1
```

## Reading the result

The two paid responses describe the same operation. An empty lookup remains unresolved. A crash before submission could leave a pending row, so a recovery worker must examine both old pending and unknown records. Resubmit only under a valid provider retry contract. Escalate unresolved operations before the evidence expires.

Each operation uses a constant number of index accesses, O(log n) with trees or expected O(1) with hash maps and bounded keys. Storage is O(n). These in-memory objects assume serialized calls. In production scope keys by merchant and operation, validate the amount from server-side order data and atomically commit the final state with the outbox insert. Avoid holding a database lock during the network call.

## Interview questions

### Why reject a changed amount on retry?

A key represents one immutable instruction. Returning an earlier receipt could make an order appear paid for the wrong amount. A changed order needs an explicit new operation after resolving the earlier one.

### What if a webhook arrives before the HTTP reply?

Verify the event with the provider's documented mechanism. Match its account, amount, currency and operation. Use a guarded transition and unique outbox entry so a late timeout cannot overwrite paid.

### Can a uniqueness constraint alone prevent two external charges?

It constrains the local ledger. Concurrent workers could still issue external calls. Coordinate claims, reuse the provider operation identity and reconcile against provider records. Also constrain how many active payment operations a single order may have.

## Revision

Persist intent first. Keep ambiguous outcomes visible. Reconcile with the original identity and make fulfillment independently idempotent.
