{"id": "lld-static", "p": "lld", "g": "Object model", "title": "Static members", "level": "Intermediate", "tags": ["Keep one catalog rule without creating global order state", "Object model"], "prerequisites": "Class scope and object lifetimes", "related": ["friends-statics", "lld-objects"], "sources": {"Const keyword in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/const-keyword-in-cpp/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Keep one catalog rule without creating global order state

A store offers a fixed five-item basket limit. A developer places both the limit and the current item count in static members to avoid passing them around. The sixth shopper discovers that the first five shoppers have collectively filled their basket. The design confused a rule common to the class with changing state that belongs to one object.

A static data member has one storage location for a given class regardless of the number of objects. An immutable constant expresses the common policy without coordinating writes. A static member function has no implicit receiver, so it is useful for a calculation that needs only its arguments and the shared rule.

Mutable process-wide state has additional costs. Tests need isolation, simultaneous access requires coordination and different deployments or tenants cannot easily use different rules. When the rule must vary by store, pass an immutable configuration into each basket or a factory instead.

```dot
"Basket class · limit 5" -> {"Basket A" "Basket B"} [label="common rule"]
"Basket A" -> "Count 5"
"Basket B" -> "Count 1"
```

## Worked example

A adds three items and then two more. B can still add one. A rejects a sixth item while B retains four available slots. Querying whether a request is even possible for an empty basket needs no object, whereas asking whether it fits a particular basket needs that basket's current count.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <cassert>
class Basket {
    int count = 0;
public:
    static constexpr int limit = 5;
    static bool possible(int n) { return n > 0 && n <= limit; }
    bool add(int n) {
        if (!possible(n) || n > remaining()) return false;
        count += n;
        return true;
    }
    int remaining() const { return limit-count; }
};
int main() {
    Basket a, b;
    bool first = a.add(3), next = a.add(2);
    bool independent = b.add(1), excess = a.add(1);
    assert(first && next && independent && !excess);
    assert(!Basket::possible(-1));
    std::cout << Basket::limit << " " << a.remaining()
              << " " << b.remaining() << "\n";
    assert(a.remaining()==0 && b.remaining()==4);
}
```

```text
5 0 4
```

## Reading the result

The class-wide validation rejects impossible standalone requests. The instance checks the actual remaining space. Each operation is constant time and n baskets need n counters. The constant can be used directly in C++17. Immutable policy removes shared writes to the limit but does not make concurrent additions to a single basket safe.

## Interview questions

### Why is remaining an instance method?

Two baskets can return different answers at the same moment. It needs access to the receiver's count.

### Would an atomic static count fix the original defect?

It might serialize updates to the wrong shared quantity. Correct state ownership must come before synchronization.

### How do you introduce premium limits without testing global mutations?

Capture a validated per-basket policy at creation. Test two baskets with different policies side by side and specify what happens to an existing basket during a plan change.

## Revision

Share constants deliberately. Keep user-specific state with the user-specific object and test two live instances to expose accidental sharing.
