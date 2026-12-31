{"id": "prefer-composition", "p": "lld", "g": "Principles", "title": "Composition over inheritance", "level": "Intermediate", "tags": ["Combine independent choices without a subclass for every pair", "Principles"], "prerequisites": "Object ownership and virtual behavior", "related": ["lld-composition", "strategy"], "sources": {"Replace Inheritance with Delegation": "https://refactoring.guru/replace-inheritance-with-delegation", "Object Composition-Delegation in C++ with Examples - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/object-composition-delegation-in-c-with-examples/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Combine independent choices without a subclass for every pair

A dispatch system handles ordinary and urgent messages. Either kind can go to an inbox or a status panel. An inheritance-first design introduces OrdinaryInbox, UrgentInbox, OrdinaryPanel and UrgentPanel. A third delivery channel requires adding both urgency variants. Introducing a language choice multiplies the combinations again.

Identify which decisions vary independently. A prefix policy decides how to label a message. A destination decides where the resulting text goes. A dispatcher holds the chosen collaborators and delegates to each. A new destination implements one contract and can work with any existing prefix policy.

Composition still needs meaningful contracts. Prefixing must not deliver anything. Delivery must receive the final message and report or propagate failure. The example uses synchronous local output, so the collaborators can be simple value objects and callable functions. It avoids introducing an inheritance hierarchy for every small operation.

```dot
"Dispatcher" -> "Label policy" [label="format"]
"Dispatcher" -> "Destination" [label="deliver"]
"Label policy" -> {"Ordinary" "Urgent"}
"Destination" -> {"Inbox" "Panel"}
```

## Worked example

Two labeling modes and two destinations offer four combinations. Add an archive destination and all six combinations are possible using two label behaviors and three destinations. In the example the same urgent label appears on both channels while the inbox also receives an ordinary message.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <string>
#include <iostream>
#include <functional>
#include <vector>
#include <cassert>
using Label = std::function<std::string(const std::string&)>;
using Send = std::function<void(const std::string&)>;
struct Dispatch {
    Label label;
    Send send;
    void deliver(const std::string& msg) const { send(label(msg)); }
};
int main() {
    std::vector<std::string> log;
    Label plain = [](const std::string& s){ return s; };
    Label urgent = [](const std::string& s){ return "! "+s; };
    Send inbox = [&](const std::string& s){ log.push_back("inbox "+s); };
    Send panel = [&](const std::string& s){ log.push_back("panel "+s); };
    Dispatch a{urgent,inbox}, b{urgent,panel}, c{plain,inbox};
    a.deliver("due"); b.deliver("due"); c.deliver("read");
    for (const auto& line : log) std::cout << line << "\n";
    assert(log.size()==3 && log[2]=="inbox read");
}
```

```text
inbox ! due
panel ! due
inbox read
```

## Reading the result

The dispatcher stores callable wrappers by value. The two destination closures borrow the log, so it is created first and outlives them. Formatting and storing a message take linear work in the output length. The log grows with all messages. In production require nonempty callables at construction and prevent shared destination writes from racing. Asynchronous delivery also requires an owned message and a safe destination lifetime.

## Interview questions

### Does composition eliminate the need to test combinations?

No. It reduces the number of concrete implementations. Interaction tests still matter where a destination places constraints on message length or encoding.

### When is public inheritance appropriate?

When every instance genuinely satisfies the base contract and clients need to substitute implementations through that interface.

### What if urgent messages must never use the panel?

The choices are not completely independent. Validate allowed combinations during construction or expose a factory that produces only supported configurations.

## Revision

Find independent axes of change and delegate each to a small collaborator. Make lifetimes, invalid combinations and delivery outcomes explicit.
