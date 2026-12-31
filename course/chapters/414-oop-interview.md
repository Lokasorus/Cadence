{"id": "oop-interview", "p": "book", "g": "OOP", "title": "Interview scenarios", "level": "Advanced", "tags": ["Design a lending desk under changing requirements", "OOP"], "prerequisites": "Object contracts, ownership and exceptions", "related": ["interfaces", "exceptions"], "sources": {"Object Composition-Delegation in C++ with Examples - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/object-composition-delegation-in-c-with-examples/", "Inheritance in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/inheritance-in-c/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Design a lending desk under changing requirements

An interviewer asks for a library checkout system. Start by separating a title from a physical copy. Two copies of one title can be lent independently. Scope this exercise to one branch, fixed copies, one borrower per copy and an explicit return. Reservations, fines and persistent storage are follow-up requirements.

An initial design stores a boolean on Book and a separate list on Member. A failure between those updates can leave the two views inconsistent. Model the active loan once as a mapping from copy ID to borrower ID. Availability is absence from the mapping. A desk owns the collection and enforces membership of the copy catalog. A borrower ID refers to an externally validated identity.

Use behavior-focused methods. A duplicate checkout must preserve the original loan. A return must match the borrower. A caller needs to distinguish unknown copy, occupied copy and incorrect return so the caller can display useful guidance.

```dot
"Desk" -> "Registered copies" [label="owns"]
"Desk" -> "Active loans" [label="maintains"]
"Active loans" -> "Copy ID" [label="unique key"]
"Active loans" -> "Borrower ID" [label="reference"]
```

## Worked example

Copies 41 and 42 belong to the same title. Ana checks out 41. Bo's attempt at 41 returns busy, while checkout of 42 succeeds. Bo cannot return Ana's copy. Ana returns 41 and only then can Bo acquire it. Ending with two loans to Bo is legal under the stated requirements.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <cassert>
#include <iostream>
#include <map>
#include <set>
#include <string>
class Desk {
    std::set<int> copies{41,42};
    std::map<int,std::string> loans;
public:
    std::string borrow(int id, const std::string& who) {
        if (!copies.count(id)) return "unknown";
        if (who.empty()) return "invalid";
        return loans.emplace(id,who).second ? "lent" : "busy";
    }
    std::string giveBack(int id, const std::string& who) {
        if (!copies.count(id)) return "unknown";
        auto it = loans.find(id);
        if (it == loans.end() || it->second != who) return "mismatch";
        loans.erase(it);
        return "returned";
    }
};
void check(std::string result, std::string expected) {
    assert(result == expected);
    std::cout << result << "\n";
}
int main() {
    Desk desk;
    check(desk.borrow(41,"Ana"),"lent");
    check(desk.borrow(41,"Bo"),"busy");
    check(desk.borrow(42,"Bo"),"lent");
    check(desk.giveBack(41,"Bo"),"mismatch");
    check(desk.giveBack(41,"Ana"),"returned");
    check(desk.borrow(41,"Bo"),"lent");
    check(desk.borrow(99,"Bo"),"unknown");
}
```

```text
lent
busy
lent
mismatch
returned
lent
unknown
```

## Reading the result

A failed insertion preserves the existing borrower. Neither method exposes the map. Tree lookup takes O(log n) comparisons with bounded IDs. Storage scales with copies and active loans. An enum would give typed outcomes in a larger API. This single-threaded demonstration has no authentication or persistence. Protect the entire operation for concurrent access and derive the actor from an authenticated session.

## Interview questions

### How would you support a maximum of three active loans?

Check the borrower count and reserve the copy in one transaction. A secondary index can speed the count but must stay consistent with the canonical loan records.

### How would you preserve history?

Give each loan an identity, start time and optional return time. Enforce one active loan per copy, for example through a database uniqueness rule covering open loans.

### What if a delayed retry returns a newly issued loan to the same borrower?

Require the specific loan ID and an idempotency key. Copy and borrower alone cannot distinguish two successive loans to the same person.

## Revision

Clarify the unit of identity, choose a single source of truth, encode rejection behavior and test the sequence that could break the invariant.
