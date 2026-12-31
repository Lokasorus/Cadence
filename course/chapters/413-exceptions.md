{"id": "exceptions", "p": "book", "g": "OOP", "title": "Exceptions", "level": "Intermediate", "tags": ["Committing a batch only after it succeeds", "OOP"], "prerequisites": "Stack unwinding and value semantics", "related": ["lifetime", "copy-construction"], "sources": {"Exception Handling in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/exception-handling-c/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Committing a batch only after it succeeds

A transfer screen applies a list of moves between local balances. A later invalid move should leave the original ledger untouched. Exceptions transport a failure to a handler, but throwing alone does not roll back mutations. Decide what callers may assume afterward.

The basic guarantee preserves invariants and avoids leaks. The strong guarantee leaves observable state unchanged if the operation fails. A nonthrowing operation completes without propagating an exception. Building a candidate state and committing through a nonthrowing swap is a common way to provide the strong guarantee for in-memory data.

Throw exception objects by value and normally catch by const reference. A base exception caught by value can slice away diagnostic information. Catch specific exceptions where recovery is possible and let unexpected failures propagate to an appropriate boundary.

```dot
"Original ledger" -> "Copy balances" -> "Validate and update candidate"
"Validate and update candidate" -> "Discard candidate" [label="failure"]
"Validate and update candidate" -> "Swap into ledger" [label="all valid"]
```

## Worked example

Balances start at 10 and 2. A first move of 4 creates a temporary state of 6 and 6. Moving another 7 exceeds the temporary source. The catch block must still see 10 and 2. A second batch containing 4 and 3 succeeds, yielding 3 and 9. Each committed state preserves the total of 12.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <cassert>
#include <iostream>
#include <array>
#include <stdexcept>
#include <initializer_list>
#include <limits>
using Ledger = std::array<int,2>;
void transfer(Ledger& live, std::initializer_list<int> amounts) {
    auto next = live;
    for (int n : amounts) {
        if (n <= 0 || n > next[0]) throw std::invalid_argument("funds");
        if (next[1] > std::numeric_limits<int>::max() - n)
            throw std::overflow_error("capacity");
        next[0] -= n;
        next[1] += n;
    }
    live.swap(next);
}
int main() {
    Ledger live{10,2};
    try { transfer(live,{4,7}); }
    catch (const std::invalid_argument& e) {
        std::cout << e.what() << " " << live[0] << " " << live[1] << "\n";
    }
    assert(live[0] == 10 && live[1] == 2);
    transfer(live,{4,3});
    std::cout << live[0] << " " << live[1] << "\n";
    assert(live[0] == 3 && live[1] == 9);
}
```

```text
funds 10 2
3 9
```

## Reading the result

The example assumes nonnegative starting balances and one writer. Checking the destination bound before addition prevents signed overflow. The candidate needs constant space for two accounts and the loop is linear in transfers. Copying a large ledger would make space proportional to all accounts. A database transaction can isolate concurrent changes and make committed state durable.

## A second case · Exceptions and strong guarantees

The basic exception guarantee keeps an object valid and avoids resource leaks. The strong guarantee additionally makes a failed operation appear to have had no effect on its specified state. Perform risky work on temporary state and publish it only once the final commit step cannot fail.

A settings import validates and writes eight entries before encountering an invalid ninth. Editing live settings as it goes leaves eight visible changes. Building a temporary map and swapping only after validation keeps every old setting intact when validation fails.

A memory swap cannot retract external actions such as sending an email. Delay those effects or give them an explicit recovery strategy.

## Interview questions

### Why is catching an exception insufficient for rollback?

Earlier writes to shared state survive stack unwinding unless the program provides a rollback mechanism.

### What if the final commit operation can throw halfway through?

The strong guarantee no longer follows. Choose a nonthrowing commit representation or a transactional mechanism with recovery.

### Does this protect against a crash after sending a notification?

An external side effect cannot be undone by destroying local state. Persist notification intent with the transaction and deliver it using an idempotent consumer.

## Revision

State the failure guarantee, isolate tentative changes and identify the precise step that commits them.
