{"id": "lld-memory", "p": "lld", "g": "Object model", "title": "Memory management", "level": "Advanced", "tags": ["Let a subscriber disappear without keeping it alive", "Object model"], "prerequisites": "Destructors, shared ownership and callbacks", "related": ["lld-raii", "object-memory", "lld-copy"], "sources": {"C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines", "Constructors in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/constructors-c/", "Move Constructors in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/move-constructors-in-c-with-examples/"}, "date": "2026-12-31"}

## Let a subscriber disappear without keeping it alive

A notification hub stores callbacks for every open panel. When a panel closes, the hub still owns it through a captured shared pointer. The panel stops being visible but continues to receive events and consume memory. Replacing the capture with a raw pointer risks calling an object after destruction. Determine the intended ownership graph before changing pointer types.

The application owns each panel. The hub merely wants to notify panels that are still alive. A weak pointer observes the shared ownership group without keeping the object alive. Locking it produces a temporary strong pointer if the object survives, or an empty result after destruction. Keep the returned strong reference for the full call.

The hub can prune expired entries during publication. It must also define duplicate subscriptions and whether a panel can unsubscribe or publish recursively inside a callback. This first version allows one subscription per caller by convention and forbids modification while publishing.

```dot
"Window owner" -> "Panel" [label="strong"]
"Hub" -> "Panel" [style=dashed,label="weak"]
"Publish" -> "Lock observer" -> {"Temporary owner during call" "Expired · erase"}
```

## Worked example

A and B both subscribe. The first publication reaches both and their counters become one. The window releases A. A's weak observer now expires. The second publication erases that entry, reaches B and leaves exactly one subscription. A shared pointer stored permanently by the hub would keep A alive and deliver twice on both rounds.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <memory>
#include <vector>
#include <iostream>
#include <cassert>
struct Panel {
    int received = 0;
    void notify() { ++received; }
};
class Hub {
    std::vector<std::weak_ptr<Panel>> panels;
public:
    void observe(const std::shared_ptr<Panel>& p) { panels.push_back(p); }
    std::size_t publish() {
        std::size_t write = 0;
        for (auto& weak : panels) {
            if (auto live = weak.lock()) {
                live->notify();
                panels[write++] = weak;
            }
        }
        panels.resize(write);
        return write;
    }
};
int main() {
    Hub hub;
    auto a = std::make_shared<Panel>(), b = std::make_shared<Panel>();
    std::weak_ptr<Panel> watch = a;
    hub.observe(a); hub.observe(b);
    std::cout << hub.publish() << "\n";
    assert(a->received==1 && b->received==1);
    a.reset();
    assert(watch.expired());
    std::cout << hub.publish() << "\n";
    assert(b->received==2);
}
```

```text
2
1
```

## Reading the result

The write index never advances beyond the current element. Live weak entries compact into the existing prefix, and resize discards the remaining tail. This avoids repeated vector erases that could shift the suffix quadratically. A publication takes O(subscriptions) time with constant extra working space. Expired weak entries can retain control-block storage until pruned. A quiet hub may need explicit cleanup.

## Interview questions

### Why not check expired and then use a saved raw pointer?

Lifetime can change between those steps. A successful lock gives a strong reference that protects the object during use.

### Does locking the weak pointer synchronize the panel's fields?

No. Lifetime management does not serialize concurrent writes to received. Use a single event loop, a mutex or another appropriate synchronization mechanism.

### How would you allow callbacks to unsubscribe safely?

Snapshot the selected listeners under a lock, release the lock and dispatch outside it. Specify whether an already selected listener may receive one last event. A subscription token can enforce stricter cancellation.

## Revision

Draw strong and weak ownership edges. Acquire temporary ownership for the call, prune dead entries and specify reentrancy and synchronization.
