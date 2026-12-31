{"id": "lld-raii", "p": "lld", "g": "Object model", "title": "Constructors and destructors", "level": "Intermediate", "tags": ["Make a seat reservation safe across early returns", "Object model"], "prerequisites": "Destruction order and exceptions", "related": ["lifetime", "lld-memory"], "sources": {"Constructors in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/constructors-c/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Make a seat reservation safe across early returns

A booking operation reserves a seat, validates a voucher and then either commits or abandons the hold. In a manual implementation every return path must remember to release a temporary reservation. One newly added error branch can strand capacity. Bind the obligation to a small stack object.

A Hold constructor tries to insert a seat into an inventory. If the seat is already present, construction fails and ownership never transfers. A successfully constructed Hold releases its seat on destruction unless commit has transferred responsibility to the inventory. The holder cannot be copied, because two independent cleanup obligations for the same seat could release a later booking.

The inventory must outlive every hold. Accept it by reference and keep the owner outside the operation. The destructor must be safe while exceptions propagate. In a process-local example cleanup is a container operation. Remote calls need a more robust recovery protocol.

```dot
"Seat available" -> "Temporary hold" [label="acquire"]
"Temporary hold" -> "Seat available" [label="return or unwind"]
"Temporary hold" -> "Confirmed booking" [label="commit"]
"Confirmed booking" -> "Reject duplicate"
```

## Worked example

An invalid voucher returns early after holding seat 7. The seat is free again immediately. A second operation throws after acquisition and must also release it. A third confirms the seat. A duplicate request fails during construction and must leave the confirmed seat intact.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <set>
#include <stdexcept>
#include <cassert>
#include <iostream>
class Hold {
    std::set<int>& taken;
    const int seat;
    bool confirmed = false;
public:
    Hold(std::set<int>& pool, int id) : taken(pool), seat(id) {
        if (!taken.insert(id).second) throw std::runtime_error("busy");
    }
    Hold(const Hold&) = delete;
    Hold& operator=(const Hold&) = delete;
    void commit() noexcept { confirmed = true; }
    ~Hold() { if (!confirmed) taken.erase(seat); }
};
void book(std::set<int>& seats, int mode) {
    Hold hold(seats,7);
    if (mode==0) return;
    if (mode==1) throw std::runtime_error("voucher");
    hold.commit();
}
int main() {
    std::set<int> seats;
    for (int mode : {0,1,2,2}) {
        try { book(seats,mode); }
        catch (const std::runtime_error& e) { std::cout << e.what() << " "; }
        std::cout << seats.size() << "\n";
        assert(seats.size()==(mode==2 ? 1u : 0u));
    }
}
```

```text
0
voucher 0
1
busy 1
```

## Reading the result

Set operations require logarithmic time in occupied seats. The guard itself has constant size. There must be no external removal and reuse during an active hold. Hide the inventory inside a booking service in a larger design. For concurrent operations protect all access, including cleanup, and use a reservation identity to prevent an old guard from clearing newer state.

## Interview questions

### Why does failed construction leave the original booking alone?

A failed insertion does not modify the set. The incomplete Hold object has no destructor call that could erase the existing entry.

### What if another throwing step follows successful insertion in the constructor?

The outer destructor would not yet be available. Use a smaller fully constructed guard member or rearrange work so acquisition is the final throwing step.

### What if a server dies while holding a remote seat?

Stack cleanup cannot run reliably after a crash. Store an expiry and ownership token with the hold and make confirmation and release conditional on that token.

## Revision

Identify the acquisition, current owner, commit transition and every exit. Test normal return, exception and duplicate acquisition separately.
