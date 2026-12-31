{"id": "virtual-functions", "p": "book", "g": "OOP", "title": "Virtual functions", "level": "Intermediate", "tags": ["Preserving the object behind a reference", "OOP"], "prerequisites": "Base references and overriding", "related": ["polymorphism", "lifetime"], "sources": {"Virtual Function in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/virtual-function-cpp/", "Pure Virtual Destructor in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/pure-virtual-destructor-c/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Preserving the object behind a reference

An image editor stores commands that can describe themselves and release their own resources. When a command is accessed through a base pointer, the compiler knows the public interface while the live object may be a crop, resize or rotation. A virtual function lets the most specific applicable implementation handle the call.

Many C++ implementations use a table of function addresses and a pointer associated with each polymorphic object. This explains the indirection, though the language does not require that exact layout. The compiler may also remove the indirect call when it can establish the concrete type.

Destruction is another operation where the concrete type matters. A base intended for ordinary deletion through base pointers should have a public virtual destructor. A smart pointer with a default base deleter still relies on that contract.

```dot
"unique_ptr to Command" -> "Live Crop object"
"Live Crop object" -> "Crop description"
"Reset owner" -> "Crop destructor" -> "Command destructor"
```

## Worked example

The owner initially holds a Crop. Calling describe through the base pointer reaches the derived override. Passing a copy by base value creates a new Command and loses the crop state. Closing the owner destroys the original Crop and then its base. The example only logs the derived release to distinguish it from destruction of the temporary copy.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <memory>
#include <string>
#include <cassert>
struct Command {
    virtual std::string describe() const { return "command"; }
    virtual ~Command() = default;
};
struct Crop : Command {
    std::string describe() const override { return "crop"; }
    ~Crop() override { std::cout << "release crop\n"; }
};
std::string sliced(Command copy) { return copy.describe(); }
int main() {
    std::unique_ptr<Command> cmd = std::make_unique<Crop>();
    std::cout << cmd->describe() << "\n";
    std::cout << sliced(*cmd) << "\n";
    assert(cmd->describe() == "crop");
    cmd.reset();
    assert(!cmd);
}
```

```text
crop
command
release crop
```

## Reading the result

A conversion of the owner preserves the allocation. The separate by-value parameter copies just the base subobject. Using a const reference there would preserve dispatch without transferring ownership. Dispatch typically costs constant work. The called function and copying can be more expensive. For a heterogeneous collection use owning pointers when the collection owns lifetimes and explicit non-owning views otherwise.

## A second case · Virtual destructors and object slicing

A C++ base subobject contains only the state defined by the base class. Copying a derived object into a base value constructs that portion alone. A base reference can preserve dynamic dispatch. Destruction through a base pointer also needs a suitable virtual destructor for ordinary polymorphic deletion.

A derived record contains 16 bytes of base information and 40 bytes of extra state. Passing it by base value preserves only 16 modeled bytes. Passing a reference keeps access to the original 56-byte object and its derived methods.

A smart pointer managing a base pointer with default deletion still needs correct destruction semantics. Virtual dispatch cannot restore state already lost by slicing.

## Interview questions

### Why write override explicitly?

A mismatch in parameter types or const qualification becomes a compile-time diagnostic instead of silently creating a different member.

### Which implementation runs during base construction?

A virtual call on the object under construction resolves within the current construction stage. It cannot rely on derived state whose initialization has not happened.

### How can a design prevent accidental slicing?

Make the base abstract where that matches the domain, restrict copying through the base and pass polymorphic objects by reference or pointer. Supply a virtual clone for independent copies when needed.

## Revision

Distinguish the static view from the dynamic object, preserve it across calls and give the owner a safe destruction path.
