{"id": "pattern-chain", "p": "lld", "g": "Design patterns", "title": "Chain of Responsibility", "level": "Intermediate", "tags": ["Route a support request to exactly one handler", "Design patterns"], "prerequisites": "Polymorphism and ordered validation", "related": ["ocp", "pattern-decorator"], "sources": {"Coder Army · 22 · Chain of Responsibility": "https://www.youtube.com/watch?v=LXVKB6deQMo", "LLD repository · lecture 22": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2022", "Chain of Responsibility": "https://refactoring.guru/design-patterns/chain-of-responsibility"}, "date": "2026-12-31"}

## Route a support request to exactly one handler

An operations desk receives ordinary questions, billing requests and urgent incidents. The first implementation checks billing first, so an urgent billing outage joins an ordinary queue. The bug comes from overlapping responsibilities. A request can match several handlers, but this service must choose one owner.

Chain of Responsibility passes a request along ordered handlers until a handler accepts it or the chain ends. State the stopping rule before drawing the diagram. Here the first nonempty answer wins. Other systems use a pipeline in which every successful check passes control forward and the first failure stops processing. Both structures use ordered delegation, but they answer different questions.

A list managed by an invoker works as a chain. Handlers need no pointer to their neighbor. Construction order expresses priority and the invoker enforces the stopping rule. A final explicit fallback makes unmatched requests visible. An unconditional handler at the start would shadow all later specialists.

```dot
"Incoming request" -> "Urgent?" [label="first"]
"Urgent?" -> "Incident team" [label="yes"]
"Urgent?" -> "Billing?" [label="no"]
"Billing?" -> "Accounts team" [label="yes"]
"Billing?" -> "General desk" [label="no"]
```

## Worked example

An urgent billing report satisfies both predicates. Incident owns it and the billing handler never runs. A normal billing question reaches Accounts. A normal course question matches neither specialist and goes to General. Counting handler calls exposes accidental execution after a result has already been chosen.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <vector>
#include <functional>
#include <string>
#include <cassert>
using namespace std;
struct Request { bool urgent,billing; };
using Handler=function<string(const Request&)>;
string route(const vector<Handler>& chain,const Request& r){
    for(const auto& h:chain){
        auto result=h(r);
        if(!result.empty()) return result;
    }
    return "general";
}
int main(){
    int checks=0;
    vector<Handler> chain{
        [](const Request& r){ return r.urgent?"incident":""; },
        [&](const Request& r){ ++checks; return r.billing?"accounts":""; }
    };
    cout << route(chain,{true,true}) << "\n";
    assert(checks==0);
    cout << route(chain,{false,true}) << "\n";
    cout << route(chain,{false,false}) << "\n";
    assert(checks==2 && route({}, {false,false})=="general");
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.*;
import java.util.function.Function;
public class Plan {
    record Request(boolean urgent,boolean billing) {}
    static String route(List<Function<Request,String>> chain,Request r){
        for(var h:chain){
            String answer=h.apply(r);
            if(!answer.isEmpty()) return answer;
        }
        return "general";
    }
    public static void main(String[] args){
        int[] checks={0};
        List<Function<Request,String>> chain=List.of(
            r->r.urgent()?"incident":"",
            r->{ checks[0]++; return r.billing()?"accounts":""; });
        System.out.println(route(chain,new Request(true,true)));
        assert checks[0]==0;
        System.out.println(route(chain,new Request(false,true)));
        System.out.println(route(chain,new Request(false,false)));
        assert checks[0]==2;
    }
}
```

```text
incident
accounts
general
```

## Reading the result

The empty string means decline. A production API could use an optional assignment or a typed result with distinct accepted, declined and failed states. An unavailable urgent specialist should not silently become a general assignment. Define escalation separately from a normal decline.

A match at position i requires i calls. Worst-case cost is O(h) for h constant-time handlers and constant additional traversal space. Handlers selected from a configuration should be captured as an immutable list for the duration of a request. Use counters here only as single-threaded test instrumentation. Keep ownership assignment atomic if multiple workers can claim a request.

## Interview questions

### What failure can a catch-all handler introduce?

Placing it before a specialist makes that specialist unreachable. Test overlapping conditions and a request for each intended route.

### How does this differ from Observer?

An observer broadcast generally informs multiple registered parties. This chain deliberately chooses one owner and stops immediately.

### Should a handler write to storage before deciding to decline?

Avoid partial effects during routing. Select the owner first, then perform an idempotent assignment. Otherwise retries or fall-through can create multiple assignments.

## Revision

State how a handler accepts, declines or fails. Test priority, stopping behavior and the empty chain. Ordering is part of the contract.
