{"id": "lld-composition", "p": "lld", "g": "Object model", "title": "Composition", "level": "Intermediate", "tags": ["Own the line items while referencing the product", "Object model"], "prerequisites": "Value members and destruction order", "related": ["lld-aggregation", "lld-raii"], "sources": {"Coder Army · LLD lecture 4": "https://www.youtube.com/watch?v=nPJyyO9pb5s", "LLD lecture 4 · repository notes": "https://github.com/adityatandon15/Low-Level-Design-Course/blob/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2004/notes.pdf", "Object Composition-Delegation in C++ with Examples - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/object-composition-delegation-in-c-with-examples/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Own the line items while referencing the product

A receipt records that two chairs sold for 800 units each. If the receipt computes its historical total from today's catalog, a later price change rewrites yesterday's sale. Capture the transaction facts in line items that belong to the receipt. Keep the product ID as a separate reference for navigation.

Composition expresses a strong whole-part relationship. A part in this design belongs to exactly one receipt, has no independent sale identity and is destroyed with its owner in memory. A filled diamond marks the whole. This model does not require a receipt to own or delete the underlying product. Two relationships in the same diagram can have different lifetime rules.

An append-only draft exposes a command to add a validated line. After sealing it rejects changes. Return totals by value. Exposing the internal vector for unrestricted mutation would let callers bypass both quantity checks and sealing.

```dot
"Receipt" -> "Line items" [dir=both,arrowtail=diamond,arrowhead=none,label="1 to many when sealed"]
"Line items" -> "Catalog product" [label="product ID"]
"Line items" -> "Captured unit price"
```

## Worked example

Record two units at 800 and one at 250. The total is 1,850. The catalog then changes the price to 900. A fresh quote would be 2,050 but the historical receipt remains 1,850. Attempting to add another item after sealing must leave the receipt unchanged.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <vector>
#include <cassert>
#include <iostream>
class Receipt {
    struct Line { int product, quantity, price; };
    std::vector<Line> lines;
    bool sealed = false;
public:
    bool add(int product, int qty, int price) {
        if (sealed || lines.size()>=100 || product<=0 || qty<1 ||
            qty>1000 || price<0 || price>1000000) return false;
        lines.push_back({product,qty,price});
        return true;
    }
    bool seal() {
        if (sealed || lines.empty()) return false;
        sealed = true;
        return true;
    }
    long long total() const {
        long long sum = 0;
        for (const auto& x : lines) sum += 1LL*x.quantity*x.price;
        return sum;
    }
};
int main() {
    int catalog = 800;
    Receipt r;
    bool a = r.add(42,2,catalog), b = r.add(10,1,250);
    bool closed = r.seal();
    catalog = 900;
    bool late = r.add(42,1,catalog);
    assert(a && b && closed && !late);
    std::cout << r.total() << " " << 2*catalog+250 << "\n";
    assert(r.total()==1850);
}
```

```text
1850 2050
```

## Reading the result

The nested line type and private vector give the receipt control of construction. The quantity, line and price limits keep the sum within a signed 64-bit integer. Append is amortized constant time and totaling n lines is linear. No special destructor is needed. The model treats a receipt as a value. If legally issued records have unique identities, distinguish reading a copy from issuing a new receipt.

## Interview questions

### Would a vector of product references preserve purchase prices?

It would expose current catalog values unless the referenced version is immutable. Captured prices preserve transaction history directly.

### Can a composite part move between owners?

Some models allow transfer provided ownership remains exclusive. This receipt forbids transfer after sealing to preserve its audit record.

### Does composition imply deleting old database receipts automatically?

In-memory lifetime and persistence retention are different decisions. Keep historical records according to the application's retention rules and coordinate writes transactionally.

## Revision

Give the whole responsibility for part creation and validity. Capture facts that must stay historical and reference objects that retain their own identity.
