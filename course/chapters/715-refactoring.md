{"id": "refactoring", "p": "lld", "g": "Principles", "title": "Refactoring", "level": "Intermediate", "tags": ["Change the implementation while preserving observable results", "Principles"], "prerequisites": "Regression tests and function extraction", "related": ["smells", "tests-core"], "sources": {"Refactoring": "https://refactoring.com/", "Extract Method": "https://refactoring.guru/extract-method"}, "date": "2026-12-31"}

## Change the implementation while preserving observable results

A shipping function repeats a computation for regular and priority deliveries. A maintainer wants to consolidate the branches. While doing so they notice that the old formula charges an extra fee when a package exceeds 500 grams by even one gram. Changing that rule during cleanup would make it difficult to tell whether a changed invoice came from the refactor or from a deliberate pricing change.

Refactoring changes internal structure while preserving observable behavior over the agreed domain. Characterization tests record what the current implementation actually does. Add independent examples for documented requirements too. Two implementations can agree on the same mistake, so equivalence alone is insufficient evidence that the business rule is right.

Here the valid domain is 1 through 5,000 grams and two priority modes. The fee is 40 for the first 500 grams, 10 for each additional started 500-gram block and 25 extra for priority. Extract the block calculation and keep the priority adjustment independent.

```dot
"Existing function" -> "Characterization examples"
"Characterization examples" -> "Extract extra blocks" -> "Simplify mode selection"
"Simplify mode selection" -> "Compare both implementations"
"Compare both implementations" -> {"Mismatch · inspect" "Equivalent on domain"}
```

## Worked example

At 500 grams the fee is 40. At 501 it becomes 50, and at 1,000 it remains 50. At 1,001 another block begins and priority makes the total 40 + 20 + 25 = 85. For positive weights, subtracting one before integer division places 500 and 501 on opposite sides of the correct boundary.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <cassert>
int original(int grams,bool priority) {
    if (priority) {
        if (grams<=500) return 65;
        return 65+10*((grams-500+499)/500);
    }
    if (grams<=500) return 40;
    return 40+10*((grams-500+499)/500);
}
int extraBlocks(int grams) { return (grams-1)/500; }
int revised(int grams,bool priority) {
    return 40 + 10*extraBlocks(grams) + (priority ? 25 : 0);
}
int main() {
    int checked=0;
    for (int g=1;g<=5000;++g) {
        for (bool urgent : {false,true}) {
            assert(original(g,urgent)==revised(g,urgent));
            ++checked;
        }
    }
    assert(revised(500,false)==40 && revised(501,false)==50);
    assert(revised(1000,false)==50 && revised(1001,true)==85);
    std::cout << checked << " cases\n" << revised(1001,true) << "\n";
}
```

```text
10000 cases
85
```

## Reading the result

For weights above 500 the old numerator simplifies to grams − 1. For valid lighter weights the new quotient is zero. This establishes the equivalence on both branches. The comparison runs 10,000 deterministic checks with assertions enabled, while each pricing call uses constant time and space. Invalid weights and unbounded integer arithmetic are outside this fixture. Keep validation at the documented boundary.

## Interview questions

### Why preserve a known bug during a refactor?

Separating behavior-preserving changes from fixes makes each review and rollback easier. A serious bug can be fixed first with a focused regression test.

### What else besides return values might matter?

Exceptions, persistent writes, output ordering, observable calls and any promised resource or timing limits can be part of the contract.

### How would you approach a much larger input space?

Partition boundaries, add representative and generated cases, check properties such as monotonicity where appropriate and compare against independent requirements. Record exactly what remains untested.

## Revision

Define the observable contract, capture current behavior, take small steps and separate intended policy changes from structural cleanup.
